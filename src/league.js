// ===== Café league groundwork (beta): "Your café", QR check-ins, Club Points, café rankings =====
// Rules this code keeps (Lezeki ecosystem rules, Derrick 2026-12-15; see docs/league.md):
//  - Club Points are a score only: shown to the player and counted in café rankings. Nothing can be bought,
//    redeemed or spent with them, and Hanpan has no currency of its own (Lezeki coins are the only coins).
//  - Club Points come only from check-ins (visits). Never from game results or chips. No spend/bill feature here:
//    later, points become each café's Lezeki points, issued and spent through Lezeki's till, not stored in Firebase.
//  - Cafés rank in the Kopitiam Cup by the skill rating of their regulars, not by chips won.
// Data (plain Firestore fields so the security rules can check them):
//  cafes/<id>      {name, area, staff:[uid], qd:[weekday 0-6], qf, qt (quiet hours, Malaysia time), t}
//  cafecodes/<id>  {code, prev, t}           rotating check-in code; only staff can read it
//  regulars/<uid>  {home, since, ext, t}     your café; ext = Lezeki account id (for "Sign in with Lezeki" later)
//  visits/<uid>__<day>  {uid, cafe, day, code, at}   one check-in per day; day = days since 1970 in Malaysia time
//  plays/<uid>__<day>   {uid, cafe, day, n, g:[games], mate, at}  rounds played that day at the café you checked in to
//  levelups/<uid>__<cafe>__<level>  {uid, cafe, level, pts, ext, at}  "player reached level N at café Y", for Lezeki to act on
//  admins/<uid>    created by hand in the Firebase console

const LG_TZ = 8 * 3600e3, LG_DAY = 864e5;
const LG_VISIT = 5, LG_ROUND = 1, LG_ROUND_CAP = 10, LG_STREAK = [[3, 10], [5, 20]], LG_REF = 10, LG_ROTATE = 120e3, LG_ACTIVE = 10, LG_CUP_MIN = 3;
const lgDay = (t = Date.now()) => Math.floor((t + LG_TZ) / LG_DAY);
const monthId = (t = Date.now()) => new Date(t + LG_TZ).toISOString().slice(0, 7);
const lgLocal = t => new Date(t + LG_TZ); // read with getUTC* to get Malaysia time
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

st.lg = { tab: 'mine', cafes: [], member: null, admin: false, visits: [], plays: [], ups: null, members: [], mvisits: [], mplays: [], toast: '', refs: {}, msg: '', err: false, busy: false,
  intro: 0, ci: null, counter: null, ccode: null, edit: null, loaded: false, url: '' };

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
const visitPts = v => LG_VISIT * (lgQuiet(lgCafe(v.cafe), v.at) ? 2 : 1);
// ----- Club Points: activity only (visits, rounds played at the café, missions, streaks, friends). Never winning or skill. -----
const MISSIONS = [
  ['r3', 'Play 3 rounds at the café', 5, p => p.n >= 3],
  ['g2', 'Play 2 different games', 3, p => (p.g || []).length >= 2],
  ['mate', 'Play a round with another regular of this café', 5, p => !!p.mate],
];
// every point, with the café it counts for; computed from visits and plays, never stored as a balance
function lgItems(){
  const L = st.lg, cn = id => lgCafe(id)?.name || 'a café', home = L.member?.home || null;
  const items = L.visits.map(v => ({ t: v.at, cafe: v.cafe, n: visitPts(v), what: 'Check-in at ' + cn(v.cafe) + (visitPts(v) > LG_VISIT ? ' (quiet hours, double)' : '') }));
  L.plays.forEach(p => {
    const t = p.at || 0, r = Math.min(p.n | 0, LG_ROUND_CAP);
    if (r) items.push({ t, cafe: p.cafe, n: r * LG_ROUND, what: `${r} round${r === 1 ? '' : 's'} played at ${cn(p.cafe)}` });
    MISSIONS.forEach(([id, name, n, ok]) => { if (ok(p)) items.push({ t: t + 1, cafe: p.cafe, n, what: 'Mission: ' + name }); });
  });
  const byMonth = {}; L.visits.forEach(v => { const m = monthId(v.at); (byMonth[m] = byMonth[m] || []).push(v); });
  Object.entries(byMonth).forEach(([m, vs]) => {
    vs.sort((a, b) => a.at - b.at); const cnt = {}; vs.forEach(v => cnt[v.cafe] = (cnt[v.cafe] || 0) + 1);
    const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
    LG_STREAK.forEach(([k, n]) => { if (vs.length >= k) items.push({ t: vs[k - 1].at + 1, cafe: top, n, what: `${k} visits in ${m}` }); });
  });
  st.lg.members.filter(f => f.ref === st.uid && L.refs[f.id]).forEach(f => items.push({ t: L.refs[f.id], cafe: home, n: LG_REF, what: 'Brought a friend: ' + pName(f.id) }));
  return items.filter(x => x.cafe && x.n).sort((a, b) => b.t - a.t);
}
// café levels: from that café's points only
const LG_LEVELS = [0, 30, 80, 150, 250, 400, 600, 850, 1150, 1500];
const LG_LNAMES = ['Newcomer', 'Visitor', 'Regular', 'Familiar Face', 'Table Captain', 'House Favourite', 'Café Pillar', 'Kopitiam Legend', 'Kopitiam Legend II', 'Kopitiam Legend III'];
function lgLevel(pts){
  let l = 1; LG_LEVELS.forEach((x, i) => { if (pts >= x) l = i + 1; });
  const next = LG_LEVELS[l] ?? null;
  return { level: l, name: LG_LNAMES[l - 1], pts, from: LG_LEVELS[l - 1], next };
}
function lgCafePts(items, cafe){ return items.filter(x => x.cafe === cafe).reduce((a, x) => a + x.n, 0); }
// badges: activity only
function lgBadges(){
  const L = st.lg, vs = L.visits, rounds = L.plays.reduce((a, p) => a + (p.n | 0), 0);
  const games = new Set(L.plays.flatMap(p => p.g || []));
  const mcount = {}; vs.forEach(v => { const m = monthId(v.at); mcount[m] = (mcount[m] || 0) + 1; });
  const days = vs.map(v => v.day).sort((a, b) => a - b); let run = 0, best = 0; days.forEach((d, i) => { run = i && d === days[i - 1] + 1 ? run + 1 : 1; best = Math.max(best, run); });
  return [
    ['☕', 'First visit', 'Check in at a café', vs.length >= 1],
    ['🔁', 'Regular', '5 visits in one month', Object.values(mcount).some(n => n >= 5)],
    ['🔥', 'On a roll', 'Check in 3 days in a row', best >= 3],
    ['🀄', 'Table regular', 'Play 20 rounds at cafés', rounds >= 20],
    ['🎲', 'Explorer', 'Play 3 different games at cafés', games.size >= 3],
    ['🌙', 'Quiet-hour hero', '3 check-ins in quiet hours', vs.filter(v => visitPts(v) > LG_VISIT).length >= 3],
    ['🤝', 'Host', 'Bring a friend who checks in', st.lg.members.some(f => f.ref === st.uid && L.refs[f.id])],
  ].map(([icon, name, how, got]) => ({ icon, name, how, got }));
}
// for Lezeki later: the player's café, points per café and levels (a score, not a balance)
function leagueSummary(){
  const items = lgItems(); const cafes = {};
  items.forEach(x => { cafes[x.cafe] = cafes[x.cafe] || 0; cafes[x.cafe] += x.n; });
  const levels = Object.fromEntries(Object.entries(cafes).map(([c, p]) => [c, lgLevel(p).level]));
  return { home: st.lg.member?.home || null, ext: st.lg.member?.ext || null, points: items.reduce((a, x) => a + x.n, 0), cafes, levels, items };
}
// record each new café level once, as an event Lezeki can turn into that café's reward (voucher, stamps)
let lgUpBusy = false;
async function lgLevelUps(){
  const L = st.lg; if (lgUpBusy || !L.ups || !st.uid || !L.member) return; lgUpBusy = true;
  try {
    const sum = leagueSummary(); const fresh = [];
    for (const [cafe, lv] of Object.entries(sum.levels)){
      if (!lgCafe(cafe)) continue;
      for (let l = 2; l <= lv; l++){
        const id = st.uid + '__' + cafe + '__' + l; if (L.ups.has(id)) continue;
        await st.db.doc('levelups/' + id).set({ uid: st.uid, cafe, level: l, pts: sum.cafes[cafe], ext: L.member.ext || null, at: Date.now() });
        L.ups.add(id); fresh.push([cafe, l]);
      }
    }
    if (fresh.length){ const [c, l] = fresh[fresh.length - 1]; L.toast = `Level ${l} at ${lgCafe(c).name}: ${LG_LNAMES[l - 1]}!`; render(); }
  } catch (e){ console.warn('levelups', e); }
  lgUpBusy = false;
}
// called after every finished round (profile.js): counts it if you checked in at a café today
async function leagueRound(s){
  const L = st.lg; if (!st.db || !st.uid || !L.member || !s || !Array.isArray(s.players)) return;
  const day = lgDay(), v = L.visits.find(x => x.day === day); if (!v) return;
  const humans = s.players.filter(p => !p.bot); if (humans.length < 2) return;
  const ref = st.db.doc('plays/' + st.uid + '__' + day);
  try {
    const snap = await ref.get(); const cur = snap.exists ? snap.data() : null;
    if (cur && cur.n >= LG_ROUND_CAP) return;
    const uidOf = p => p.uid || String(p.id || '').replace(/-[a-z0-9]{4}$/, '');
    const mate = humans.some(p => uidOf(p) !== st.uid && L.members.some(m => m.id === uidOf(p) && m.home === v.cafe));
    const g = [...new Set([...(cur?.g || []), s.game])].slice(0, 6);
    await ref.set({ uid: st.uid, cafe: v.cafe, day, n: (cur?.n || 0) + 1, g, mate: !!(cur?.mate || mate), at: Date.now() });
  } catch (e){ console.warn('plays', e); }
}
// friends you invited count once they have checked in somewhere
function lgRefCheck(){
  st.lg.members.filter(f => f.ref === st.uid && !(f.id in st.lg.refs)).forEach(f => {
    st.lg.refs[f.id] = 0;
    st.db.collection('visits').where('uid', '==', f.id).get().then(q => { const t = Math.min(...q.docs.map(d => d.data().at || Infinity)); if (q.docs.length){ st.lg.refs[f.id] = t; lgRefresh(); } else delete st.lg.refs[f.id]; }).catch(() => {});
  });
  Object.keys(st.lg.refs).forEach(k => { if (!st.lg.refs[k]) delete st.lg.refs[k]; });
}
window.HP_LEAGUE = { summary: () => leagueSummary(), levels: LG_LEVELS };

function lgSay(msg, err){ st.lg.msg = msg; st.lg.err = !!err; st.lg.busy = false; render(); }

// ----- loading -----
let lgSubs = [];
function leagueInit(){
  if (!st.db || !window.HP_STANDALONE) return;
  const p = new URLSearchParams(location.search);
  const ci = p.get('ci'), ref = p.get('ref');
  if (ref && /^[A-Za-z0-9]{6,64}$/.test(ref) && !ls('hp-lg-ref')) ls('hp-lg-ref', ref);
  if (ci && /^[a-z0-9-]{3,24}\.[A-Z0-9]{6}$/.test(ci)) st.lg.ci = { cafe: ci.split('.')[0], code: ci.split('.')[1] };
  st.lg.url = location.origin + location.pathname;
  if (ci || ref){ history.replaceState(null, '', location.pathname + location.hash); }
  st.db.collection('cafes').onSnapshot(q => { st.lg.cafes = q.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => String(a.name).localeCompare(b.name)); lgRefresh(); }, () => {});
  st.db.collection('regulars').onSnapshot(q => { st.lg.members = q.docs.map(d => ({ id: d.id, ...d.data() })); st.lg.member = st.lg.members.find(m => m.id === st.uid) || null; st.lg.loaded = true; lgRefCheck(); lgRefresh(); }, () => {});
  if (st.uid){
    st.db.collection('visits').where('uid', '==', st.uid).onSnapshot(q => { st.lg.visits = q.docs.map(d => d.data()); lgRefresh(); lgLevelUps(); }, () => {});
    st.db.collection('plays').where('uid', '==', st.uid).onSnapshot(q => { st.lg.plays = q.docs.map(d => d.data()); lgRefresh(); lgLevelUps(); }, () => {});
    st.db.collection('levelups').where('uid', '==', st.uid).get().then(q => { st.lg.ups = new Set(q.docs.map(d => d.id)); lgLevelUps(); }).catch(() => {});
    st.db.doc('admins/' + st.uid).get().then(s => { st.lg.admin = !!s.exists; lgRefresh(); }).catch(() => {});
  }
  if (st.lg.ci){ st.view = 'league'; st.lg.tab = 'mine'; render(); }
  if (st.lg.ci) setTimeout(lgAutoCheckin, 800);
}
function lgRefresh(){ if (st.view === 'league' || st.view === 'lobby') render(); lgLevelUps(); }

// ----- actions -----
function lgNewMember(cafe){ const r = ls('hp-lg-ref'); return { home: cafe, since: Date.now(), ext: null, ref: r && r !== st.uid ? r : null }; }
async function lgJoin(cafe){
  if (!lgGoogle()) return lgSay('Sign in with Google first, so your café and points stay with you on every device.', true);
  if (!lgCafe(cafe)) return lgSay('That café is not in Hanpan yet.', true);
  const m = st.lg.member;
  if (m && m.home === cafe) return lgSay('This is already your café.');
  if (m && m.home && Date.now() - m.since < 30 * LG_DAY){
    const d = new Date(m.since + 30 * LG_DAY).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    return lgSay(`You can change your café once a month. Next change from ${d}.`, true);
  }
  st.lg.busy = true; render();
  try {
    await st.db.doc('regulars/' + st.uid).set(m ? { home: cafe, since: Date.now(), ext: m.ext || null, ref: m.ref || null } : lgNewMember(cafe));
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
    if (!st.lg.member) await st.db.doc('regulars/' + st.uid).set(lgNewMember(cafe));
    await st.db.doc('visits/' + st.uid + '__' + day).set({ uid: st.uid, cafe, day, code, at: Date.now() });
    const c = lgCafe(cafe); const n = lgQuiet(c, Date.now()) ? LG_VISIT * 2 : LG_VISIT;
    st.lg.ci = null; lgSay(`Checked in at ${c.name}. +${n} Club Points${n > LG_VISIT ? ' (quiet-hour double)' : ''}.`);
  } catch (e){ lgSay('That code did not work. Codes change every 2 minutes, so scan the QR at the counter again.', true); }
}
function lgAutoCheckin(){
  const ci = st.lg.ci; if (!ci) return;
  if (!st.lg.cafes.length) return setTimeout(lgAutoCheckin, 800);
  if (!lgGoogle()){ st.lg.msg = 'Sign in with Google below, then scan the café QR again to check in.'; st.lg.err = true; return render(); }
  lgCheckin(ci.cafe, ci.code);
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

// ----- café rankings: Kopitiam Cup (regulars' skill) and Club Points this month (check-ins) -----
let lgMonth = { id: null, at: 0 };
function lgMonthVisits(){
  const mid = monthId(); if (lgMonth.id === mid && Date.now() - lgMonth.at < 60e3) return;
  lgMonth = { id: mid, at: Date.now() };
  const d0 = lgDay(Date.parse(mid + '-01T00:00:00Z') - LG_TZ);
  st.db.collection('visits').where('day', '>=', d0).get().then(q => { st.lg.mvisits = q.docs.map(d => d.data()); if (st.lg.tab === 'cup') render(); }).catch(() => {});
  st.db.collection('plays').where('day', '>=', d0).get().then(q => { st.lg.mplays = q.docs.map(d => d.data()); if (st.lg.tab === 'cup') render(); }).catch(() => {});
}
function lgPointsBoard(){
  const by = {}, add = (c, n) => { if (lgCafe(c)) by[c] = (by[c] || 0) + n; };
  st.lg.mvisits.forEach(v => add(v.cafe, visitPts(v)));
  st.lg.mplays.forEach(p => { add(p.cafe, Math.min(p.n | 0, LG_ROUND_CAP) * LG_ROUND); MISSIONS.forEach(([, , n, ok]) => { if (ok(p)) add(p.cafe, n); }); });
  return st.lg.cafes.map(c => ({ c, pts: by[c.id] || 0 })).sort((a, b) => b.pts - a.pts);
}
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
  const m = st.lg.member, c = m && lgCafe(m.home), sum = leagueSummary(), lv = c && lgLevel(sum.cafes[c.id] || 0);
  return `<section class="panel lgentry" style="margin-top:24px" aria-label="Your café">
    <div class="top" style="margin-bottom:4px"><h2>☕ Your café <span class="tag">Beta</span></h2><button class="btn small" id="lgopen">${c ? 'Open' : 'Find your café'}</button></div>
    <p class="small muted" style="margin:0">${c ? `<b>${esc(c.name)}</b> · Level ${lv.level} ${esc(lv.name)} · ${sum.points} Club Point${sum.points === 1 ? '' : 's'}` : 'Play for a café near you. Check in when you visit and earn Club Points.'}</p>
  </section>`;
}

const LG_INTRO = [
  ['☕', 'Pick your café', 'Choose the café you play at most. You play for that café, and it shows next to your name.'],
  ['📷', 'Scan the QR when you visit', 'Every partner café has a QR code at the counter. Scan it with your phone camera to check in, once a day.'],
  ['⭐', 'Points show your loyalty', 'Check-ins, rounds played at the café and daily missions earn Club Points and raise your café level. Points are a score, not money. Winning never earns points.'],
];
function leagueView(){
  const L = st.lg;
  if (L.intro || (!ls('hp-lg-intro') && !L.member && !L.ci)){
    const i = L.intro ? L.intro - 1 : 0, s = LG_INTRO[i];
    return `<div class="wrap"><div class="top"><h2>Your café</h2><button class="btn" id="lgback">Back</button></div>
      <div class="panel lgintro"><div class="lgbig">${s[0]}</div><p class="small muted">Step ${i + 1} of 3</p><h3>${s[1]}</h3><p>${s[2]}</p>
      <div class="row" style="justify-content:center"><button class="btn" id="lgskip">Skip</button><button class="btn pri" id="lgnext" data-i="${i}">${i < 2 ? 'Next' : 'Got it'}</button></div></div></div>`;
  }
  const tabs = [['mine', 'Your café'], ['cup', 'Café rankings']];
  if (lgStaffOf().length) tabs.push(['counter', 'Counter']);
  if (L.admin) tabs.push(['admin', 'Manage cafés']);
  const body = L.tab === 'cup' ? lgCupHTML() : L.tab === 'counter' ? lgCounterHTML() : L.tab === 'admin' ? lgAdminHTML() : lgMineHTML();
  return `<div class="wrap"><div class="top"><h2>☕ Your café <span class="tag">Beta</span></h2><div class="row"><button class="btn small" id="lghelp">How it works</button><button class="btn" id="lgback">Back</button></div></div>
    <div class="row" role="tablist" style="margin-bottom:14px">${tabs.map(([k, n]) => `<button class="btn" role="tab" data-lgtab="${k}" aria-pressed="${L.tab === k}">${n}</button>`).join('')}</div>
    ${L.toast ? `<div class="lgtoast" role="status">🎉 ${esc(L.toast)} <button class="btn small" id="lgtoastx">OK</button></div>` : ''}
    ${L.msg ? `<p class="${L.err ? 'err' : 'lgok'}" role="status">${esc(L.msg)}</p>` : ''}
    ${body}</div>`;
}

function lgMineHTML(){
  const L = st.lg, m = L.member, c = m && lgCafe(m.home);
  if (!lgGoogle()) return `<div class="panel"><p>Sign in with Google so your café and points stay with you on every device.</p>${acctHTML()}</div>`;
  const sum = leagueSummary();
  const pick = `<div class="lgcafes">${L.cafes.length ? L.cafes.map(x => `<button class="btn lgcafe" data-lgjoin="${esc(x.id)}" aria-pressed="${m && m.home === x.id}"><b>${esc(x.name)}</b><span class="small muted">${esc(x.area || '')}${lgQuietText(x) ? ' · double points ' + esc(lgQuietText(x)) : ''}</span></button>`).join('') : '<p class="small muted">No partner cafés yet.</p>'}</div>`;
  if (!c) return `<div class="panel"><h3>Pick your café</h3><p class="small muted">The café you play at most. You can change it once a month.</p>${pick}</div>`;
  const today = L.visits.some(v => v.day === lgDay());
  return `<div class="hero" style="align-items:start">
    <div class="panel"><p class="small muted" style="margin:0">Your café</p><h3 style="margin:2px 0">${esc(c.name)}</h3><p class="small muted" style="margin:0">${esc(c.area || '')}</p>
      ${lgQuietText(c) ? `<p class="small">Double points: ${esc(lgQuietText(c))}</p>` : ''}
      ${lgLevelHTML(sum, c)}
      <h4>Check in ${today ? '<span class="tag">Done today ✓</span>' : ''}</h4>
      <p class="small muted">At the café, scan the QR at the counter with your phone camera. No camera? Pick the café and type the code under the QR.</p>
      <div class="row"><select id="lgcic" aria-label="Café">${L.cafes.map(x => `<option value="${esc(x.id)}" ${x.id === c.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
        <input id="lgcode" maxlength="6" placeholder="Code" style="max-width:110px;text-transform:uppercase" autocomplete="off"><button class="btn" id="lgci" ${L.busy || today ? 'disabled' : ''}>Check in</button></div>
      <details style="margin-top:12px"><summary class="small" style="cursor:pointer">Change café</summary>${pick}</details>
    </div>
    <div class="panel">${lgMissionsHTML()}${lgBadgesHTML()}
      <h4>Bring a friend</h4><p class="small muted">Send your invite link. When your friend checks in at any café, you get ${LG_REF} Club Points.</p>
      <button class="btn small" id="lginv">Copy invite link</button>
      <h4>Points history</h4>
      <ul class="lghist">${sum.items.slice(0, 12).map(x => `<li><span class="small">${esc(x.what)}<br><span class="muted">${new Date(x.t).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span></span><b>${x.n ? '+' + x.n : '0'}</b></li>`).join('') || '<li class="small muted">Nothing yet. Check in on your next visit.</li>'}</ul>
    </div></div>`;
}

function lgLevelHTML(sum, c){
  const pts = sum.cafes[c.id] || 0, lv = lgLevel(pts);
  const pct = lv.next ? Math.round((pts - lv.from) / (lv.next - lv.from) * 100) : 100;
  return `<div class="lglevel"><div><span class="lglv">Level ${lv.level}</span> <b>${esc(lv.name)}</b></div>
    <div class="lgbar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>
    <div class="small"><b>${pts}</b> Club Points here${lv.next ? ` · ${lv.next - pts} to Level ${lv.level + 1}` : ' · top level'}${sum.points > pts ? ` · ${sum.points} in total` : ''}</div></div>
    <p class="small muted">Points and levels come from visiting and playing at the café, never from winning. Club Points are a score, not money: they can't be bought, redeemed or given away. Cafés may later give a reward when you reach a new level, through Lezeki.</p>`;
}
function lgMissionsHTML(){
  const day = lgDay(), visited = st.lg.visits.some(v => v.day === day), p = st.lg.plays.find(x => x.day === day) || { n: 0, g: [], mate: false };
  return `<h4 style="margin-top:0">Today's missions</h4>
    ${visited ? '' : '<p class="small muted">Check in at a café to start today\'s missions. Rounds count when 2 or more people play.</p>'}
    <ul class="lgmis">
      <li class="${visited ? 'done' : ''}"><span>${visited ? '✓' : '○'} Check in at a café</span><b>+${LG_VISIT}</b></li>
      <li class="${p.n ? 'done' : ''}"><span>${p.n ? '✓' : '○'} Play rounds at the café (${Math.min(p.n, LG_ROUND_CAP)}/${LG_ROUND_CAP})</span><b>+${LG_ROUND} each</b></li>
      ${MISSIONS.map(([, name, n, ok]) => `<li class="${ok(p) ? 'done' : ''}"><span>${ok(p) ? '✓' : '○'} ${esc(name)}</span><b>+${n}</b></li>`).join('')}
    </ul>`;
}
function lgBadgesHTML(){
  const b = lgBadges();
  return `<h4>Badges <span class="small muted">${b.filter(x => x.got).length}/${b.length}</span></h4>
    <div class="lgbadges">${b.map(x => `<span class="lgbadge ${x.got ? 'got' : ''}" title="${esc(x.how)}"><i>${x.icon}</i><b>${esc(x.name)}</b><small>${esc(x.how)}</small></span>`).join('')}</div>`;
}

function lgCupHTML(){
  lgMonthVisits();
  const rows = lgCup(), pts = lgPointsBoard(); const mine = st.lg.member && st.lg.member.home;
  const month = new Date(Date.now() + LG_TZ).toLocaleString(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return `<div class="hero" style="align-items:start"><div class="panel"><h3 style="margin-top:0">Kopitiam Cup · ${month}</h3>
    <p class="small muted">Cafés rank by the skill of their regulars: the average rating of members who played ${LG_ACTIVE}+ ranked rounds this month. A café needs ${LG_CUP_MIN} such regulars to rank. Chips won never count.</p>
    <ol class="lgcup">${rows.map((r, i) => `<li class="${r.c.id === mine ? 'me' : ''}"><span><b>${r.n >= LG_CUP_MIN ? i + 1 + '.' : '–'} ${esc(r.c.name)}</b><br><span class="small muted">${r.members} member${r.members === 1 ? '' : 's'} · ${r.n} active</span></span><b>${r.n >= LG_CUP_MIN ? r.avg : '<span class="small muted">needs ' + (LG_CUP_MIN - r.n) + ' more</span>'}</b></li>`).join('') || '<li class="small muted">No partner cafés yet.</li>'}</ol></div>
    <div class="panel"><h3 style="margin-top:0">Most loyal café · ${month}</h3>
    <p class="small muted">Club Points from everyone's check-ins, rounds and missions at each café this month.</p>
    <ol class="lgcup">${pts.map((r, i) => `<li class="${r.c.id === mine ? 'me' : ''}"><span><b>${r.pts ? i + 1 + '.' : '–'} ${esc(r.c.name)}</b></span><b>${r.pts} pts</b></li>`).join('') || '<li class="small muted">No partner cafés yet.</li>'}</ol></div></div>`;
}

function lgCounterHTML(){
  const L = st.lg, mine = lgStaffOf();
  if (!mine.length) return `<div class="panel"><p>This screen is for café staff. Ask the Hanpan team to add you as staff of your café.</p></div>`;
  if (!L.counter || !mine.some(c => c.id === L.counter)){ L.counter = mine[0].id; }
  if (!lgTimer) setTimeout(() => lgCounterStart(L.counter), 0);
  const c = lgCafe(L.counter), cc = L.ccode && L.ccode.cafe === c.id ? L.ccode : null;
  return `<div class="hero" style="align-items:start">
    <div class="panel" style="text-align:center">
      ${mine.length > 1 ? `<div class="row" style="justify-content:center">${mine.map(x => `<button class="btn small" data-lgctr="${esc(x.id)}" aria-pressed="${x.id === c.id}">${esc(x.name)}</button>`).join('')}</div>` : ''}
      <h3>Check in at ${esc(c.name)}</h3><p class="small muted">Players scan this with their phone camera. It changes every 2 minutes, so it only works here.</p>
      ${cc ? lgQR(L.url + '?ci=' + c.id + '.' + cc.code, 260) + `<div class="code" style="font-size:40px">${esc(cc.code)}</div>` : '<p class="muted">Making a code…</p>'}
      <p class="small muted">Join this café and check in · ${lgQuiet(c, Date.now()) ? 'Quiet hours now: double points' : 'Hanpan café league'}</p>
    </div>
    <div class="panel"><h3 style="margin-top:0">Today at the counter</h3>
      <p class="small muted">Keep this screen open on a tablet or spare phone by the till. Club Points come from check-ins only.</p>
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
    <p class="small muted">Quiet hours (double points)</p>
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
  on('#lgtoastx', 'click', () => { st.lg.toast = ''; render(); });
  on('#lginv', 'click', async e => { const u = st.lg.url + '?ref=' + st.uid; try { await navigator.clipboard.writeText(u); e.target.textContent = 'Copied'; } catch (_){ e.target.textContent = u; } });
  on('#lgci', 'click', () => lgCheckin($('#lgcic').value, $('#lgcode').value));
  on('#lgcode', 'keydown', e => { if (e.key === 'Enter') lgCheckin($('#lgcic').value, $('#lgcode').value); });
  on('[data-lgctr]', 'click', e => lgCounterStart(e.currentTarget.dataset.lgctr));
  on('#lgnew', 'click', () => { st.lg.edit = 'new'; render(); });
  on('[data-lgedit]', 'click', e => { st.lg.edit = e.currentTarget.dataset.lgedit; render(); });
  on('#lgcancel', 'click', () => { st.lg.edit = null; render(); });
  on('#lgsave', 'click', lgSaveCafe);
  on('[data-lgqd]', 'click', e => { const b = e.currentTarget; b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); });
  on('[data-lgaddstaff]', 'click', e => { const id = e.currentTarget.dataset.lgaddstaff; const v = document.querySelector(`[data-lgstaffin="${id}"]`).value; lgStaff(id, v); });
  on('[data-lgaddme]', 'click', e => lgStaff(e.currentTarget.dataset.lgaddme, { uid: st.uid }));
  on('[data-lgunstaff]', 'click', e => { const [c, u] = e.currentTarget.dataset.lgunstaff.split('|'); lgStaff(c, '-' + u); });
}
