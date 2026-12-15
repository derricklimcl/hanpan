// ===== Café league groundwork (beta): "Your café", check-ins, Club Coins, Kopitiam Cup =====
// Rules this code keeps (see docs/league.md):
//  - Club Coins come only from visiting (check-in) and spending (recorded by café staff). Never from game results or chips.
//  - Coins cannot be bought, cashed out or sent to another player. Nothing here sells anything.
//  - Cafés rank in the Kopitiam Cup by the skill rating of their regulars, not by chips won.
// Data (plain Firestore fields so the security rules can check them):
//  cafes/<id>      {name, area, staff:[uid], qd:[weekday 0-6], qf, qt (quiet hours, Malaysia time), t}
//  cafecodes/<id>  {code, prev, t}           rotating check-in code; only staff can read it
//  members/<uid>   {home, since, ext, t}     your café; ext = loyalty-app member id (set by the loyalty app later)
//  visits/<uid>__<day>  {uid, cafe, day, code, at}   one check-in per day; day = days since 1970 in Malaysia time
//  spends/<id>     {uid, cafe, amt, by, at}   written by café staff at the counter
//  admins/<uid>    created by hand in the Firebase console

const LG_TZ = 8 * 3600e3, LG_DAY = 864e5;
const LG_VISIT = 5, LG_SPEND = 10, LG_SPEND_MIN = 10, LG_ROTATE = 120e3, LG_ACTIVE = 10, LG_CUP_MIN = 3;
const lgDay = (t = Date.now()) => Math.floor((t + LG_TZ) / LG_DAY);
const monthId = (t = Date.now()) => new Date(t + LG_TZ).toISOString().slice(0, 7);
const lgLocal = t => new Date(t + LG_TZ); // read with getUTC* to get Malaysia time
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

st.lg = { tab: 'mine', cafes: [], member: null, admin: false, visits: [], spends: [], members: [], msg: '', err: false, busy: false,
  intro: 0, pay: null, ci: null, counter: null, ccode: null, amt: '', edit: null, loaded: false, url: '' };

// ----- helpers -----
const lgCafe = id => st.lg.cafes.find(c => c.id === id);
const lgGoogle = () => !!(window.HP_AUTH && st.acct && !st.acct.guest);
const lgStaffOf = () => st.lg.cafes.filter(c => (c.staff || []).includes(st.uid));
function lgQuiet(c, t){
  if (!c || !Array.isArray(c.qd) || !c.qd.length) return false;
  const d = lgLocal(t); const h = d.getUTCHours();
  return c.qd.includes(d.getUTCDay()) && h >= (c.qf | 0) && h < (c.qt | 0);
}
function lgQuietText(c){
  if (!c || !Array.isArray(c.qd) || !c.qd.length) return '';
  const days = c.qd.slice().sort().map(d => WD[d]).join(', ');
  const hr = h => { h = h | 0; return (h % 12 || 12) + (h < 12 ? ' am' : ' pm'); };
  return `${days}, ${hr(c.qf)} to ${hr(c.qt)}`;
}
const visitCoins = v => LG_VISIT * (lgQuiet(lgCafe(v.cafe), v.at) ? 2 : 1);
const spendCoins = s => (+s.amt >= LG_SPEND_MIN ? LG_SPEND : 0);
// what the loyalty app will read: everything a member earned, and why
function leagueSummary(){
  const vs = st.lg.visits, sp = st.lg.spends;
  const items = [...vs.map(v => ({ t: v.at, n: visitCoins(v), what: 'Check-in at ' + (lgCafe(v.cafe)?.name || 'a café') + (visitCoins(v) > LG_VISIT ? ' (quiet hours, double)' : '') })),
    ...sp.map(s => ({ t: s.at, n: spendCoins(s), what: 'Spent RM' + (+s.amt).toFixed(2) + ' at ' + (lgCafe(s.cafe)?.name || 'a café') }))].sort((a, b) => b.t - a.t);
  return { home: st.lg.member?.home || null, ext: st.lg.member?.ext || null, coins: items.reduce((a, x) => a + x.n, 0), items };
}
window.HP_LEAGUE = { summary: () => leagueSummary() };

function lgSay(msg, err){ st.lg.msg = msg; st.lg.err = !!err; st.lg.busy = false; render(); }

// ----- loading -----
let lgSubs = [];
function leagueInit(){
  if (!st.db || !window.HP_STANDALONE) return;
  const p = new URLSearchParams(location.search);
  const ci = p.get('ci'), pay = p.get('pay');
  if (ci && /^[a-z0-9-]{3,24}\.[A-Z0-9]{6}$/.test(ci)) st.lg.ci = { cafe: ci.split('.')[0], code: ci.split('.')[1] };
  if (pay && /^[A-Za-z0-9]{6,64}$/.test(pay)) st.lg.pay = pay;
  st.lg.url = location.origin + location.pathname;
  if (ci || pay){ history.replaceState(null, '', location.pathname + location.hash); }
  st.db.collection('cafes').onSnapshot(q => { st.lg.cafes = q.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => String(a.name).localeCompare(b.name)); lgRefresh(); }, () => {});
  st.db.collection('members').onSnapshot(q => { st.lg.members = q.docs.map(d => ({ id: d.id, ...d.data() })); st.lg.member = st.lg.members.find(m => m.id === st.uid) || null; st.lg.loaded = true; lgRefresh(); }, () => {});
  if (st.uid){
    st.db.collection('visits').where('uid', '==', st.uid).onSnapshot(q => { st.lg.visits = q.docs.map(d => d.data()); lgRefresh(); }, () => {});
    st.db.collection('spends').where('uid', '==', st.uid).onSnapshot(q => { st.lg.spends = q.docs.map(d => d.data()); lgRefresh(); }, () => {});
    st.db.doc('admins/' + st.uid).get().then(s => { st.lg.admin = !!s.exists; lgRefresh(); }).catch(() => {});
  }
  if (st.lg.ci || st.lg.pay){ st.view = 'league'; st.lg.tab = st.lg.pay ? 'counter' : 'mine'; render(); }
  if (st.lg.ci) setTimeout(lgAutoCheckin, 800);
}
function lgRefresh(){ if (st.view === 'league' || st.view === 'lobby') render(); }

// ----- actions -----
async function lgJoin(cafe){
  if (!lgGoogle()) return lgSay('Sign in with Google first, so your café and coins stay with you on every device.', true);
  if (!lgCafe(cafe)) return lgSay('That café is not in Hanpan yet.', true);
  const m = st.lg.member;
  if (m && m.home === cafe) return lgSay('This is already your café.');
  if (m && m.home && Date.now() - m.since < 30 * LG_DAY){
    const d = new Date(m.since + 30 * LG_DAY).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    return lgSay(`You can change your café once a month. Next change from ${d}.`, true);
  }
  st.lg.busy = true; render();
  try {
    await st.db.doc('members/' + st.uid).set({ home: cafe, since: Date.now(), ext: m ? (m.ext || null) : null });
    lgSay(`${lgCafe(cafe).name} is now your café.`);
  } catch (e){ lgSay('Could not save your café. Try again.', true); }
}
async function lgCheckin(cafe, code){
  if (!lgGoogle()) return lgSay('Sign in with Google first, then scan the café QR again.', true);
  code = String(code || '').toUpperCase().trim();
  if (!lgCafe(cafe)) return lgSay('Pick the café you are at.', true);
  if (!/^[A-Z0-9]{6}$/.test(code)) return lgSay('The café code has 6 letters and numbers. Ask the counter.', true);
  const day = lgDay();
  if (st.lg.visits.some(v => v.day === day)) return lgSay('You already checked in today. Come back tomorrow!');
  st.lg.busy = true; render();
  try {
    if (!st.lg.member) await st.db.doc('members/' + st.uid).set({ home: cafe, since: Date.now(), ext: null });
    await st.db.doc('visits/' + st.uid + '__' + day).set({ uid: st.uid, cafe, day, code, at: Date.now() });
    const c = lgCafe(cafe); const n = lgQuiet(c, Date.now()) ? LG_VISIT * 2 : LG_VISIT;
    st.lg.ci = null; lgSay(`Checked in at ${c.name}. +${n} Club Coins${n > LG_VISIT ? ' (quiet-hour double)' : ''}.`);
  } catch (e){ lgSay('That code did not work. Codes change every 2 minutes, so scan the QR at the counter again.', true); }
}
function lgAutoCheckin(){
  const ci = st.lg.ci; if (!ci) return;
  if (!st.lg.cafes.length) return setTimeout(lgAutoCheckin, 800);
  if (!lgGoogle()){ st.lg.msg = 'Sign in with Google below, then scan the café QR again to check in.'; st.lg.err = true; return render(); }
  lgCheckin(ci.cafe, ci.code);
}
async function lgRecordSpend(){
  const cafe = st.lg.counter, uid = st.lg.pay, amt = Math.round(parseFloat(st.lg.amt) * 100) / 100;
  if (!cafe || !(lgCafe(cafe)?.staff || []).includes(st.uid)) return lgSay('Only staff of this café can record a spend.', true);
  if (!uid) return lgSay('Scan the member\'s QR first.', true);
  if (uid === st.uid) return lgSay('Staff cannot record their own spending.', true);
  if (!(amt > 0 && amt < 100000)) return lgSay('Enter the bill amount in RM.', true);
  st.lg.busy = true; render();
  try {
    await st.db.doc('spends/' + rid(10) + rid(10)).set({ uid, cafe, amt, by: st.uid, at: Date.now() });
    st.lg.pay = null; st.lg.amt = '';
    lgSay(`Saved RM${amt.toFixed(2)}.${amt >= LG_SPEND_MIN ? ` The member gets ${LG_SPEND} Club Coins.` : ` Bills under RM${LG_SPEND_MIN} earn no coins.`}`);
  } catch (e){ lgSay('Could not save. Check you are signed in as staff.', true); }
}
async function lgFindMember(h){
  h = String(h || '').trim().replace(/^@/, '').toLowerCase();
  if (!/^[a-z0-9_]{3,15}$/.test(h)) return lgSay('Type the member\'s @username.', true);
  try { const s = await st.db.doc('handles/' + h).get(); if (!s.exists) return lgSay('No player has that username.', true); st.lg.pay = s.data().uid; lgSay(''); }
  catch (e){ lgSay('Could not look that up.', true); }
}

// counter screen: keeps a fresh check-in code while it is open
let lgTimer = null;
async function lgRotate(){
  const cafe = st.lg.counter; if (!cafe || st.view !== 'league' || st.lg.tab !== 'counter'){ clearInterval(lgTimer); lgTimer = null; return; }
  const code = Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
  const prev = st.lg.ccode && st.lg.ccode.cafe === cafe ? st.lg.ccode.code : code;
  try { await st.db.doc('cafecodes/' + cafe).set({ code, prev }); st.lg.ccode = { cafe, code, at: Date.now() }; render(); }
  catch (e){ lgSay('Could not refresh the check-in code. Are you staff here?', true); }
}
function lgCounterStart(cafe){
  st.lg.counter = cafe; clearInterval(lgTimer); lgRotate(); lgTimer = setInterval(lgRotate, LG_ROTATE);
}

// admin: cafés and staff
async function lgSaveCafe(){
  const f = id => document.getElementById(id);
  const name = f('lgcn').value.trim().slice(0, 40), area = f('lgca').value.trim().slice(0, 40);
  const qd = [...document.querySelectorAll('[data-lgqd]')].filter(b => b.getAttribute('aria-pressed') === 'true').map(b => +b.dataset.lgqd);
  const qf = Math.max(0, Math.min(23, parseInt(f('lgqf').value) || 0)), qt = Math.max(qf, Math.min(24, parseInt(f('lgqt').value) || 0));
  if (name.length < 2) return lgSay('Give the café a name.', true);
  const id = st.lg.edit && st.lg.edit !== 'new' ? st.lg.edit : name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 20) + '-' + rid(3);
  const old = lgCafe(id);
  try { await st.db.doc('cafes/' + id).set({ name, area, staff: old ? old.staff || [] : [], qd, qf, qt }); st.lg.edit = null; lgSay('Saved ' + name + '.'); }
  catch (e){ lgSay('Could not save the café. Only admins can.', true); }
}
async function lgStaff(cafe, add){
  const c = lgCafe(cafe); if (!c) return;
  let uid = add && add.uid ? add.uid : add;
  if (typeof add === 'string' && !add.startsWith('-')){
    const h = add.trim().replace(/^@/, '').toLowerCase();
    try { const s = await st.db.doc('handles/' + h).get(); if (!s.exists) return lgSay('No player has that username.', true); uid = s.data().uid; } catch (e){ return lgSay('Could not look that up.', true); }
  }
  const staff = (c.staff || []).slice();
  if (typeof add === 'string' && add.startsWith('-')){ const i = staff.indexOf(add.slice(1)); if (i >= 0) staff.splice(i, 1); }
  else if (!staff.includes(uid)) staff.push(uid);
  try { await st.db.doc('cafes/' + cafe).set({ name: c.name, area: c.area || '', staff: staff.slice(0, 20), qd: c.qd || [], qf: c.qf | 0, qt: c.qt | 0 }); lgSay('Staff updated.'); }
  catch (e){ lgSay('Could not update staff.', true); }
}

// ----- Kopitiam Cup: cafés ranked by their regulars' skill -----
function lgCup(){
  const mid = monthId(); const stats = (st.lb && st.lb.stats) || [];
  const by = {};
  st.lg.members.forEach(m => {
    if (!lgCafe(m.home)) return;
    const d = stats.find(x => x.id === m.id); if (!d || !d.mo || d.mo.id !== mid || d.mo.n < LG_ACTIVE) return;
    const best = Math.max(...Object.values(d.r || {}).map(r => r.v || 0), 0); if (!best) return;
    (by[m.home] = by[m.home] || []).push(best);
  });
  return st.lg.cafes.map(c => { const a = by[c.id] || []; return { c, n: a.length, avg: a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0,
    members: st.lg.members.filter(m => m.home === c.id).length }; })
    .sort((a, b) => (b.n >= LG_CUP_MIN) - (a.n >= LG_CUP_MIN) || b.avg - a.avg || b.members - a.members);
}

// ----- QR codes (qrcode-generator, MIT) -----
function lgQR(text, px = 220){
  if (typeof qrcode !== 'function') return `<p class="small">${esc(text)}</p>`;
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(), m = 4; let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return `<svg class="lgqr" width="${px}" height="${px}" viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" role="img" aria-label="QR code" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#111"/></svg>`;
}

// ----- views -----
function leagueEntry(){
  if (!st.db || !window.HP_STANDALONE) return '';
  const m = st.lg.member, c = m && lgCafe(m.home), coins = leagueSummary().coins;
  return `<section class="panel lgentry" style="margin-top:24px" aria-label="Your café">
    <div class="top" style="margin-bottom:4px"><h2>☕ Your café <span class="tag">Beta</span></h2><button class="btn small" id="lgopen">${c ? 'Open' : 'Find your café'}</button></div>
    <p class="small muted" style="margin:0">${c ? `<b>${esc(c.name)}</b> · ${coins} Club Coin${coins === 1 ? '' : 's'}` : 'Play for a café near you. Check in when you visit and earn Club Coins.'}</p>
  </section>`;
}

const LG_INTRO = [
  ['☕', 'Pick your café', 'Choose the café you play at most. You play for that café, and it shows next to your name.'],
  ['📷', 'Scan the QR when you visit', 'Every partner café has a QR code at the counter. Scan it with your phone camera to check in, once a day.'],
  ['🪙', 'Coins come from visiting', 'Check-ins and café bills earn Club Coins. Winning games never earns coins, so everyone earns the same way.'],
];
function leagueView(){
  const L = st.lg;
  if (L.intro || (!ls('hp-lg-intro') && !L.member && !L.pay && !L.ci)){
    const i = L.intro ? L.intro - 1 : 0, s = LG_INTRO[i];
    return `<div class="wrap"><div class="top"><h2>Your café</h2><button class="btn" id="lgback">Back</button></div>
      <div class="panel lgintro"><div class="lgbig">${s[0]}</div><p class="small muted">Step ${i + 1} of 3</p><h3>${s[1]}</h3><p>${s[2]}</p>
      <div class="row" style="justify-content:center"><button class="btn" id="lgskip">Skip</button><button class="btn pri" id="lgnext" data-i="${i}">${i < 2 ? 'Next' : 'Got it'}</button></div></div></div>`;
  }
  const tabs = [['mine', 'Your café'], ['cup', 'Café rankings']];
  if (lgStaffOf().length || L.pay) tabs.push(['counter', 'Counter']);
  if (L.admin) tabs.push(['admin', 'Manage cafés']);
  const body = L.tab === 'cup' ? lgCupHTML() : L.tab === 'counter' ? lgCounterHTML() : L.tab === 'admin' ? lgAdminHTML() : lgMineHTML();
  return `<div class="wrap"><div class="top"><h2>☕ Your café <span class="tag">Beta</span></h2><div class="row"><button class="btn small" id="lghelp">How it works</button><button class="btn" id="lgback">Back</button></div></div>
    <div class="row" role="tablist" style="margin-bottom:14px">${tabs.map(([k, n]) => `<button class="btn" role="tab" data-lgtab="${k}" aria-pressed="${L.tab === k}">${n}</button>`).join('')}</div>
    ${L.msg ? `<p class="${L.err ? 'err' : 'lgok'}" role="status">${esc(L.msg)}</p>` : ''}
    ${body}</div>`;
}

function lgMineHTML(){
  const L = st.lg, m = L.member, c = m && lgCafe(m.home);
  if (!lgGoogle()) return `<div class="panel"><p>Sign in with Google so your café and coins stay with you on every device.</p>${acctHTML()}</div>`;
  const sum = leagueSummary();
  const pick = `<div class="lgcafes">${L.cafes.length ? L.cafes.map(x => `<button class="btn lgcafe" data-lgjoin="${esc(x.id)}" aria-pressed="${m && m.home === x.id}"><b>${esc(x.name)}</b><span class="small muted">${esc(x.area || '')}${lgQuietText(x) ? ' · double coins ' + esc(lgQuietText(x)) : ''}</span></button>`).join('') : '<p class="small muted">No partner cafés yet.</p>'}</div>`;
  if (!c) return `<div class="panel"><h3>Pick your café</h3><p class="small muted">The café you play at most. You can change it once a month.</p>${pick}</div>`;
  const today = L.visits.some(v => v.day === lgDay());
  return `<div class="hero" style="align-items:start">
    <div class="panel"><p class="small muted" style="margin:0">Your café</p><h3 style="margin:2px 0">${esc(c.name)}</h3><p class="small muted" style="margin:0">${esc(c.area || '')}</p>
      ${lgQuietText(c) ? `<p class="small">Double coins: ${esc(lgQuietText(c))}</p>` : ''}
      <div class="lgcoins"><b>${sum.coins}</b> Club Coins</div>
      <p class="small muted">Earned by visiting and spending, never by winning. Coins can't be bought, cashed out or given away. Rewards for coins come with the café loyalty app.</p>
      <h4>Check in ${today ? '<span class="tag">Done today ✓</span>' : ''}</h4>
      <p class="small muted">At the café, scan the QR at the counter with your phone camera. No camera? Pick the café and type the code under the QR.</p>
      <div class="row"><select id="lgcic" aria-label="Café">${L.cafes.map(x => `<option value="${esc(x.id)}" ${x.id === c.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
        <input id="lgcode" maxlength="6" placeholder="Code" style="max-width:110px;text-transform:uppercase" autocomplete="off"><button class="btn" id="lgci" ${L.busy || today ? 'disabled' : ''}>Check in</button></div>
      <details style="margin-top:12px"><summary class="small" style="cursor:pointer">Change café</summary>${pick}</details>
    </div>
    <div class="panel" style="text-align:center"><h3 style="margin-top:0">Your member QR</h3><p class="small muted">Show this when you pay, so staff can add your coins.</p>
      ${lgQR(L.url + '?pay=' + st.uid, 200)}
      ${st.profile && st.profile.h ? `<p class="small">@${esc(st.profile.h)}</p>` : ''}
      <h4 style="text-align:left">Coin history</h4>
      <ul class="lghist">${sum.items.slice(0, 12).map(x => `<li><span class="small">${esc(x.what)}<br><span class="muted">${new Date(x.t).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span></span><b>${x.n ? '+' + x.n : '0'}</b></li>`).join('') || '<li class="small muted">Nothing yet. Check in on your next visit.</li>'}</ul>
    </div></div>`;
}

function lgCupHTML(){
  const rows = lgCup(); const mine = st.lg.member && st.lg.member.home;
  return `<div class="panel"><h3 style="margin-top:0">Kopitiam Cup · ${new Date(Date.now() + LG_TZ).toLocaleString(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' })}</h3>
    <p class="small muted">Cafés rank by the skill of their regulars: the average rating of members who played ${LG_ACTIVE}+ ranked rounds this month. A café needs ${LG_CUP_MIN} such regulars to rank. Chips won never count.</p>
    <ol class="lgcup">${rows.map((r, i) => `<li class="${r.c.id === mine ? 'me' : ''}"><span><b>${r.n >= LG_CUP_MIN ? i + 1 + '.' : '–'} ${esc(r.c.name)}</b><br><span class="small muted">${r.members} member${r.members === 1 ? '' : 's'} · ${r.n} active</span></span><b>${r.n >= LG_CUP_MIN ? r.avg : '<span class="small muted">needs ' + (LG_CUP_MIN - r.n) + ' more</span>'}</b></li>`).join('') || '<li class="small muted">No partner cafés yet.</li>'}</ol></div>`;
}

function lgCounterHTML(){
  const L = st.lg, mine = lgStaffOf();
  if (!mine.length) return `<div class="panel"><p>This screen is for café staff. Ask the Hanpan team to add you as staff of your café.</p></div>`;
  if (!L.counter || !mine.some(c => c.id === L.counter)){ L.counter = mine[0].id; }
  if (!lgTimer) setTimeout(() => lgCounterStart(L.counter), 0);
  const c = lgCafe(L.counter), cc = L.ccode && L.ccode.cafe === c.id ? L.ccode : null;
  const payName = L.pay ? pName(L.pay) + (pHandle(L.pay) ? ' ' + pHandle(L.pay) : '') : '';
  return `<div class="hero" style="align-items:start">
    <div class="panel" style="text-align:center">
      ${mine.length > 1 ? `<div class="row" style="justify-content:center">${mine.map(x => `<button class="btn small" data-lgctr="${esc(x.id)}" aria-pressed="${x.id === c.id}">${esc(x.name)}</button>`).join('')}</div>` : ''}
      <h3>Check in at ${esc(c.name)}</h3><p class="small muted">Players scan this with their phone camera. It changes every 2 minutes, so it only works here.</p>
      ${cc ? lgQR(L.url + '?ci=' + c.id + '.' + cc.code, 260) + `<div class="code" style="font-size:40px">${esc(cc.code)}</div>` : '<p class="muted">Making a code…</p>'}
      <p class="small muted">Join this café and check in · ${lgQuiet(c, Date.now()) ? 'Quiet hours now: double coins' : 'Hanpan café league'}</p>
    </div>
    <div class="panel"><h3 style="margin-top:0">Record a bill</h3>
      <p class="small muted">Scan the member's QR with this device's camera, or type their @username. Bills of RM${LG_SPEND_MIN} or more give ${LG_SPEND} Club Coins.</p>
      ${L.pay ? `<p>Member: <b>${esc(payName)}</b> <button class="btn small" id="lgpayx">Change</button></p>
        <div class="row"><span>RM</span><input id="lgamt" inputmode="decimal" placeholder="Bill amount" value="${esc(L.amt)}" style="max-width:160px"><button class="btn pri" id="lgpay" ${L.busy ? 'disabled' : ''}>Save</button></div>`
      : `<div class="row"><input id="lgfind" placeholder="@username" style="max-width:200px" autocomplete="off"><button class="btn" id="lgfindb">Find</button></div>`}
      <p class="small muted" style="margin-top:14px">Today: ${lgTodayHTML(c.id)}</p>
    </div></div>`;
}
let lgToday = { cafe: null, n: 0, at: 0 };
function lgTodayHTML(cafe){
  if (lgToday.cafe !== cafe || Date.now() - lgToday.at > 60e3){
    lgToday = { cafe, n: lgToday.cafe === cafe ? lgToday.n : 0, at: Date.now() };
    st.db.collection('visits').where('day', '==', lgDay()).get().then(q => { lgToday.n = q.docs.filter(d => d.data().cafe === cafe).length; if (st.lg.tab === 'counter') render(); }).catch(() => {});
  }
  return `${lgToday.n} check-in${lgToday.n === 1 ? '' : 's'}`;
}

function lgAdminHTML(){
  const L = st.lg, e = L.edit && L.edit !== 'new' ? lgCafe(L.edit) : null;
  const form = L.edit ? `<div class="panel" style="margin-top:12px"><h4 style="margin-top:0">${e ? 'Edit ' + esc(e.name) : 'New café'}</h4>
    <div class="row"><input id="lgcn" placeholder="Café name" value="${esc(e?.name || '')}" maxlength="40"><input id="lgca" placeholder="Area, e.g. Bangsar" value="${esc(e?.area || '')}" maxlength="40"></div>
    <p class="small muted">Quiet hours (double coins)</p>
    <div class="row">${WD.map((d, i) => `<button class="btn small" data-lgqd="${i}" aria-pressed="${!!(e && (e.qd || []).includes(i))}">${d}</button>`).join('')}</div>
    <div class="row"><span class="small">from</span><input id="lgqf" type="number" min="0" max="23" value="${e ? e.qf | 0 : 15}" style="max-width:80px"><span class="small">to</span><input id="lgqt" type="number" min="0" max="24" value="${e ? e.qt | 0 : 18}" style="max-width:80px"><span class="small muted">(24-hour clock)</span></div>
    <div class="row"><button class="btn pri" id="lgsave">Save café</button><button class="btn" id="lgcancel">Cancel</button></div></div>` : '';
  return `<div class="panel"><div class="top"><h3 style="margin:0">Partner cafés</h3><button class="btn small" id="lgnew">Add café</button></div>${form}
    <ul class="lghist">${L.cafes.map(c => `<li><span><b>${esc(c.name)}</b> <span class="small muted">${esc(c.area || '')} · ${st.lg.members.filter(m => m.home === c.id).length} members</span><br>
      <span class="small">Staff: ${(c.staff || []).map(u => `${esc(st.lb.profiles?.[u]?.name || u.slice(0, 6))} <button class="btn small" data-lgunstaff="${esc(c.id)}|${esc(u)}" aria-label="Remove">×</button>`).join(' ') || '<span class="muted">none</span>'}</span>
      <span class="row"><input data-lgstaffin="${esc(c.id)}" placeholder="@username" style="max-width:160px"><button class="btn small" data-lgaddstaff="${esc(c.id)}">Add staff</button><button class="btn small" data-lgaddme="${esc(c.id)}">Add me</button><button class="btn small" data-lgedit="${esc(c.id)}">Edit</button></span></span></li>`).join('') || '<li class="small muted">No cafés yet. Add the first one.</li>'}</ul>
    <p class="small muted">Admins are set in the Firebase console (collection admins, document id = your user id: <code>${esc(st.uid || '')}</code>).</p></div>`;
}

function leagueBind(on){
  on('#lgopen', 'click', () => { st.view = 'league'; st.lg.msg = ''; render(); });
  on('#lgback', 'click', () => { st.view = 'lobby'; st.lg.intro = 0; st.lg.msg = ''; clearInterval(lgTimer); lgTimer = null; render(); });
  on('#lghelp', 'click', () => { st.lg.intro = 1; render(); });
  on('#lgskip', 'click', () => { ls('hp-lg-intro', '1'); st.lg.intro = 0; render(); });
  on('#lgnext', 'click', e => { const i = +e.currentTarget.dataset.i; if (i >= 2){ ls('hp-lg-intro', '1'); st.lg.intro = 0; } else st.lg.intro = i + 2; render(); });
  on('[data-lgtab]', 'click', e => { st.lg.tab = e.currentTarget.dataset.lgtab; st.lg.msg = ''; if (st.lg.tab !== 'counter'){ clearInterval(lgTimer); lgTimer = null; } render(); });
  on('[data-lgjoin]', 'click', e => lgJoin(e.currentTarget.dataset.lgjoin));
  on('#lgci', 'click', () => lgCheckin($('#lgcic').value, $('#lgcode').value));
  on('#lgcode', 'keydown', e => { if (e.key === 'Enter') lgCheckin($('#lgcic').value, $('#lgcode').value); });
  on('[data-lgctr]', 'click', e => lgCounterStart(e.currentTarget.dataset.lgctr));
  on('#lgamt', 'input', e => { st.lg.amt = e.target.value; });
  on('#lgamt', 'keydown', e => { if (e.key === 'Enter') lgRecordSpend(); });
  on('#lgpay', 'click', lgRecordSpend);
  on('#lgpayx', 'click', () => { st.lg.pay = null; render(); });
  on('#lgfindb', 'click', () => lgFindMember($('#lgfind').value));
  on('#lgfind', 'keydown', e => { if (e.key === 'Enter') lgFindMember(e.target.value); });
  on('#lgnew', 'click', () => { st.lg.edit = 'new'; render(); });
  on('[data-lgedit]', 'click', e => { st.lg.edit = e.currentTarget.dataset.lgedit; render(); });
  on('#lgcancel', 'click', () => { st.lg.edit = null; render(); });
  on('#lgsave', 'click', lgSaveCafe);
  on('[data-lgqd]', 'click', e => { const b = e.currentTarget; b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); });
  on('[data-lgaddstaff]', 'click', e => { const id = e.currentTarget.dataset.lgaddstaff; const v = document.querySelector(`[data-lgstaffin="${id}"]`).value; lgStaff(id, v); });
  on('[data-lgaddme]', 'click', e => lgStaff(e.currentTarget.dataset.lgaddme, { uid: st.uid }));
  on('[data-lgunstaff]', 'click', e => { const [c, u] = e.currentTarget.dataset.lgunstaff.split('|'); lgStaff(c, '-' + u); });
}
