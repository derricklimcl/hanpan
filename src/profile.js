// ===== Profiles, avatars, stats and leaderboards =====
const AVCOL = ['#e2b04a','#e05a5a','#4f9de0','#57b97a','#a77ce0','#f08a3c','#3cc2c2','#e07aae'];
const AVN = ['Cat','Bear','Fox','Panda','Rabbit','Frog','Owl','Pig','Tiger','Penguin','Monkey','Dog'];
function avFace(i){
  const S='#2a1d12', W='#fbf6e9';
  const eyes = (y=21,r=2.2,c=S) => `<circle cx="15" cy="${y}" r="${r}" fill="${c}"/><circle cx="25" cy="${y}" r="${r}" fill="${c}"/>`;
  const face = (c=W) => `<circle cx="20" cy="23" r="12" fill="${c}"/>`;
  switch(i){
    case 0: return `<path d="M9 18 L11 6 L18 13Z M31 18 L29 6 L22 13Z" fill="${W}"/>${face()}${eyes()}<path d="M18.5 25 h3 l-1.5 2z" fill="#e07aae"/><path d="M8 25 h7 M8 28 h7 M25 25 h7 M25 28 h7" stroke="${S}" stroke-width=".8"/>`;
    case 1: return `<circle cx="10" cy="13" r="5" fill="#8a5a33"/><circle cx="30" cy="13" r="5" fill="#8a5a33"/>${face('#a46a3c')}<ellipse cx="20" cy="27" rx="6" ry="4.5" fill="#e8cfae"/>${eyes(20)}<circle cx="20" cy="25.5" r="1.8" fill="${S}"/>`;
    case 2: return `<path d="M8 18 L10 4 L18 13Z M32 18 L30 4 L22 13Z" fill="#e07a2c"/><path d="M8 20 Q20 8 32 20 Q28 36 20 36 Q12 36 8 20Z" fill="#e07a2c"/><path d="M10 24 Q20 22 30 24 Q26 35 20 35 Q14 35 10 24Z" fill="${W}"/>${eyes(21)}<circle cx="20" cy="30" r="1.8" fill="${S}"/>`;
    case 3: return `<circle cx="10" cy="13" r="5" fill="${S}"/><circle cx="30" cy="13" r="5" fill="${S}"/>${face()}<ellipse cx="14.5" cy="22" rx="3.6" ry="4.4" fill="${S}"/><ellipse cx="25.5" cy="22" rx="3.6" ry="4.4" fill="${S}"/>${eyes(22,1.2,W)}<circle cx="20" cy="27.5" r="1.8" fill="${S}"/>`;
    case 4: return `<ellipse cx="14" cy="9" rx="3.4" ry="9" fill="${W}"/><ellipse cx="26" cy="9" rx="3.4" ry="9" fill="${W}"/><ellipse cx="14" cy="9" rx="1.6" ry="6" fill="#f2b8cf"/><ellipse cx="26" cy="9" rx="1.6" ry="6" fill="#f2b8cf"/>${face()}${eyes()}<path d="M18.5 25 h3 l-1.5 2z" fill="#e07aae"/>`;
    case 5: return `<circle cx="13" cy="14" r="5" fill="#57b97a"/><circle cx="27" cy="14" r="5" fill="#57b97a"/>${face('#57b97a')}<circle cx="13" cy="14" r="2.4" fill="${W}"/><circle cx="27" cy="14" r="2.4" fill="${W}"/><circle cx="13" cy="14" r="1.2" fill="${S}"/><circle cx="27" cy="14" r="1.2" fill="${S}"/><path d="M13 27 Q20 32 27 27" stroke="${S}" stroke-width="1.4" fill="none"/>`;
    case 6: return `<path d="M9 14 L12 7 L16 12Z M31 14 L28 7 L24 12Z" fill="#8a5a33"/>${face('#a46a3c')}<circle cx="15" cy="21" r="5" fill="${W}"/><circle cx="25" cy="21" r="5" fill="${W}"/>${eyes(21,2.2)}<path d="M18 26 L22 26 L20 30Z" fill="#e2a33a"/>`;
    case 7: return `<path d="M9 15 L10 7 L16 12Z M31 15 L30 7 L24 12Z" fill="#f2b8cf"/>${face('#f6c9d9')}${eyes(20)}<ellipse cx="20" cy="27" rx="5" ry="3.6" fill="#e892b2"/><circle cx="18.2" cy="27" r="1" fill="${S}"/><circle cx="21.8" cy="27" r="1" fill="${S}"/>`;
    case 8: return `<circle cx="10" cy="13" r="4.5" fill="#e88a2c"/><circle cx="30" cy="13" r="4.5" fill="#e88a2c"/>${face('#e88a2c')}<path d="M20 11 v5 M14 12 l2 4 M26 12 l-2 4 M8.5 22 h4 M27.5 22 h4" stroke="${S}" stroke-width="1.6"/><ellipse cx="20" cy="28" rx="6" ry="4.5" fill="${W}"/>${eyes(21)}<circle cx="20" cy="26" r="1.6" fill="${S}"/>`;
    case 9: return `${face(S)}<path d="M12 24 Q12 15 20 17 Q28 15 28 24 Q28 34 20 34 Q12 34 12 24Z" fill="${W}"/>${eyes(23,1.8)}<path d="M18 26 L22 26 L20 29Z" fill="#e2a33a"/>`;
    case 10: return `<circle cx="8.5" cy="22" r="4.5" fill="#a46a3c"/><circle cx="31.5" cy="22" r="4.5" fill="#a46a3c"/>${face('#8a5a33')}<path d="M12 22 Q12 15 20 17 Q28 15 28 22 Q30 33 20 33 Q10 33 12 22Z" fill="#e8cfae"/>${eyes(21)}<path d="M16 28 Q20 31 24 28" stroke="${S}" stroke-width="1.2" fill="none"/>`;
    default: return `${face('#e8cfae')}<ellipse cx="9" cy="20" rx="4" ry="8" fill="#8a5a33" transform="rotate(15 9 20)"/><ellipse cx="31" cy="20" rx="4" ry="8" fill="#8a5a33" transform="rotate(-15 31 20)"/>${eyes(21)}<ellipse cx="20" cy="26.5" rx="2.6" ry="2" fill="${S}"/><path d="M20 28.5 v2" stroke="${S}" stroke-width="1"/>`;
  }
}
function cleanAv(av){
  if (av && av.k==='ph' && typeof av.id==='string' && /^[A-Za-z0-9_-]{1,80}$/.test(av.id)) return { k:'ph', id: av.id };
  const i = av && Number.isInteger(av.i) && av.i>=0 && av.i<12 ? av.i : 0, c = av && Number.isInteger(av.c) && av.c>=0 && av.c<8 ? av.c : 0;
  return { k:'p', i, c };
}
function avatarHTML(av0, size=28){
  const av = cleanAv(av0);
  if (av.k==='ph') return `<span class="av" style="width:${size}px;height:${size}px"><img src="${window.HP_PHOTO?HP_PHOTO(av.id):'/_blob/'+av.id}" data-photo="${av.id}" alt=""></span>`;
  return `<span class="av" style="width:${size}px;height:${size}px"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="${AVCOL[av.c]}"/>${avFace(av.i)}</svg></span>`;
}
const pAv = (pl, size=26) => avatarHTML(pl && pl.av ? pl.av : (pl && pl.bot ? { k:'p', i: (pl.name||'').length*5 % 12, c: (pl.name||'').charCodeAt(0) % 8 } : null), size);

// ----- profile -----
st.profile = (()=>{ try { const p = JSON.parse(ls('hp-profile')||'null'); if (p) return { name: String(p.name||'').slice(0,16), av: cleanAv(p.av), fr: Array.isArray(p.fr) ? p.fr.filter(x=>typeof x==='string' && x.length<80).slice(-80) : [], h: typeof p.h==='string' ? p.h : '' }; } catch(e){} return { name: st.me.name||'', av: { k:'p', i: Math.floor(Math.random()*12), c: Math.floor(Math.random()*8) }, fr: [], h: '' }; })();
if (!st.me.name && st.profile.name) st.me.name = st.profile.name;
st.profile.name = st.me.name || st.profile.name;
const meP = () => ({ id: st.me.id, name: st.me.name || 'Player', uid: st.uid || null, av: st.profile.av });
let profTimer = null;
function saveProfile(){
  st.profile.name = st.me.name;
  ls('hp-profile', JSON.stringify(st.profile));
  if (!st.db || !st.uid) return;
  const sig = JSON.stringify([st.profile.name, st.profile.av, st.profile.fr, st.profile.h]); if (sig === st.profSig) return; st.profSig = sig;
  clearTimeout(profTimer);
  profTimer = setTimeout(()=>{ st.db.doc('profiles/'+st.uid).set({ name: st.profile.name, av: st.profile.av, fr: st.profile.fr || [], h: st.profile.h || '', at: Date.now() }).catch(()=>{ st.profSig = null; }); }, 600);
}
function profileCard(){
  const av = st.profile.av;
  return `<div class="pcard">
    <button class="avbtn" id="avtoggle" aria-expanded="${!!st.showAv}" aria-label="Change avatar">${avatarHTML(av, 64)}<span class="small">Change</span></button>
    <div style="flex:1"><label class="small muted" for="nm">Your name at the table</label>
    <input id="nm" maxlength="16" value="${esc(st.me.name)}" placeholder="e.g. Derrick" autocomplete="nickname"></div>
  </div>
  ${st.showAv ? `<div class="avpick panel">
    <div class="avgrid">${AVN.map((n,i)=>`<button class="avopt" data-avi="${i}" aria-pressed="${av.k==='p'&&av.i===i}" aria-label="${n}">${avatarHTML({k:'p',i,c:av.k==='p'?av.c:0},48)}</button>`).join('')}</div>
    <div class="row" style="margin-top:10px">${AVCOL.map((c,i)=>`<button class="swatch" data-avc="${i}" style="background:${c}" aria-pressed="${av.k==='p'&&av.c===i}" aria-label="Colour ${i+1}"></button>`).join('')}</div>
    ${st.assets ? `<div class="row" style="margin-top:10px"><label class="btn" for="avfile" style="display:inline-flex;align-items:center">Upload a photo</label><input type="file" id="avfile" accept="image/*" hidden><span class="small muted">${esc(st.avMsg||'')}</span></div>` : '<p class="small muted" style="margin:10px 0 0">Photo upload is available to people with edit access to this page.</p>'}
  </div>` : ''}`;
}
async function uploadPhoto(file){
  try {
    st.avMsg = 'Uploading…'; render();
    const img = await createImageBitmap(file);
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    const m = Math.min(img.width, img.height); x.drawImage(img, (img.width-m)/2, (img.height-m)/2, m, m, 0, 0, 256, 256);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
    const res = await st.assets.upload(blob);
    st.profile.av = { k:'ph', id: res.id }; st.avMsg = 'Photo saved.'; saveProfile(); render();
  } catch(e){ st.avMsg = 'Could not upload that photo.'; render(); }
}

// ----- stats -----
const weekId = () => { const d = new Date(); const day = (d.getDay()+6)%7; d.setDate(d.getDate()-day); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
function roundOutcome(s, me){
  const r = s.result; if (!r || r.draw || r.winner == null) return null;
  if (r.ff){ const o = roundOutcome({ ...s, result: { ...r, ff: null } }, me); if (!o) return o; const fo = r.ff.includes(me);
    return { won: o.won && !fo, gain: fo ? Math.min(0, o.gain) : o.gain + ((r.adj||[])[me]||0) / (s.game==='mahjong' && s.v==='riichi' ? 1000 : 1), label: o.label }; }
  if (r.gain) return { won: r.winner===me && r.gain[me]>0, gain: r.gain[me], label: gname(s.game) };
  const won = r.winner === me;
  let total = r.total != null ? r.total : (r.pay||[]).reduce((a,b)=>a+b,0);
  if (s.game==='mahjong') total += r.pot || 0;
  let gain = won ? total : -((r.pay||[])[me]||0);
  if (s.game==='mahjong' && s.v==='riichi') gain = Math.round(gain/100)/10;
  let label = gname(s.game);
  if (s.game==='gostop' && r.score) label = `Go-Stop · ${r.score.total} pts${s.go[r.winner]?', '+s.go[r.winner]+' Go':''}`;
  if (s.game==='mahjong' && r.w) { const V = MJ.VARIANTS[s.v]; label = `${V.name} mahjong · ${r.w.total} ${V.unit}${r.w.label?' '+r.w.label:''}`; }
  return { won, gain, label };
}
// ----- ranked: skill rating per game, season points across games -----
const SEASON0 = Date.UTC(2026, 0, 5); // a Monday; seasons are 8-week blocks from here
const seasonId = () => 'S' + (Math.floor((Date.now() - SEASON0) / (56 * 864e5)) + 1);
const seasonEnds = () => { const n = Math.floor((Date.now() - SEASON0) / (56 * 864e5)) + 1; return new Date(SEASON0 + n * 56 * 864e5 - 864e5); };
const TIERS = [[1400,'Jade','#3cc29a'],[1250,'Gold','#e2b04a'],[1100,'Silver','#c9d2de'],[0,'Bronze','#c98a54']];
const tierOf = (v, dragon) => dragon ? ['Dragon','#e05a5a'] : TIERS.find(t => v >= t[0]).slice(1);
const humansIn = s => s.players.filter(p => !p.bot);
// each player's chip result for this round
function gainsOf(s){
  const r = s.result || {}; const n = s.players.length;
  if (r.draw || r.winner == null) return Array(n).fill(0);
  if (r.gain) return r.gain.slice();
  const pay = r.pay || []; let total = r.total != null ? r.total : pay.reduce((a,b)=>a+b,0);
  if (s.game==='mahjong') total += r.pot || 0;
  return s.players.map((_, i) => i === r.winner ? total : -(pay[i] || 0));
}
const placeOf = (g, i) => 1 + g.filter(x => x > g[i]).length;
// +1 / +2 season points for a big hand, by game
function bigHandBonus(s, me){
  const r = s.result || {}; if (r.draw) return 0;
  if (s.game==='cpoker'){ if (r.nat && r.nat[me]) return 2; return (r.pairs||[]).some(x => x.note==='scoop' && ((x.i===me && x.v>0) || (x.j===me && x.v<0))) ? 1 : 0; }
  if (r.winner !== me) return 0;
  if (s.game==='mahjong' && r.w){ const t = r.w.total; const th = { hk:[7,10], my:[4,5], tw:[6,10], riichi:[6,11] }[s.v] || [99,99]; return t >= th[1] ? 2 : t >= th[0] ? 1 : 0; }
  if (s.game==='gostop'){ const t = r.score ? r.score.total : 0; return (s.go && s.go[me] >= 3) || t >= 15 ? 2 : t >= 10 ? 1 : 0; }
  if (s.game==='big2') return r.total >= 35 ? 2 : r.total >= 20 ? 1 : 0;
  if (s.game==='rummy') return r.total >= 100 ? 2 : r.total >= 60 ? 1 : 0;
  return 0;
}
const ratingOf = (uid, game) => { const d = st.lb.stats.find(x => x.id === uid); return d && d.r && d.r[game] ? d.r[game] : { v:1000, n:0 }; };
// my new rating after a round, from my placing against every other human at the table
function rateRound(s, me, places){
  const mine = ratingOf(st.uid, s.game); const opp = s.players.map((p,i)=>({ p, i })).filter(x => x.i !== me && !x.p.bot);
  if (!opp.length) return null;
  let sum = 0;
  for (const { p, i } of opp){
    const rj = p.uid ? ratingOf(p.uid, s.game).v : 1000;
    const E = 1 / (1 + Math.pow(10, (rj - mine.v) / 400));
    const S = places[me] < places[i] ? 1 : places[me] > places[i] ? 0 : 0.5;
    sum += S - E;
  }
  const K = mine.n < 10 ? 40 : 20;
  return { v: Math.round(mine.v + K * sum / opp.length), n: mine.n + 1, d: Math.round(K * sum / opp.length) };
}
function seasonPts(s, me, g, places){
  const n = s.players.length;
  if (places[me] === 1 && g[me] > 0) return 3 + Math.min(2, bigHandBonus(s, me));
  if ((places[me] === 2 && n >= 3) || g[me] >= 0) return 1 + (s.game==='cpoker' ? Math.min(2, bigHandBonus(s, me)) : 0);
  return 0;
}
function addPts(d, game, pts){
  const sid = seasonId(), wid = weekId();
  if (!d.sp || d.sp.id !== sid) d.sp = { id: sid, g: {} }; d.sp.g[game] = (d.sp.g[game] || 0) + pts;
  if (!d.wp || d.wp.id !== wid) d.wp = { id: wid, g: {} }; d.wp.g[game] = (d.wp.g[game] || 0) + pts;
}
async function recordStats(s){
  const me = myIdx(); if (me < 0 || !st.db || !st.uid || !s.rid) return;
  if (typeof leagueRound === 'function') leagueRound(s); // café rounds played (activity, not results)
  const o = roundOutcome(s, me); const draw = !!(s.result && s.result.draw);
  if (!o && !draw) return;
  const ranked = humansIn(s).length >= 2;
  const ref = st.db.doc('stats/'+st.uid);
  try {
    const snap = await ref.get();
    const d = snap.exists ? JSON.parse(JSON.stringify(snap.data())) : {};
    if (d.lk === s.rid) return;
    if (o){
      d.g = d.g || {}; const g = d.g[s.game] = d.g[s.game] || { p:0, w:0, c:0, best:0, bl:'', st:0, bs:0 };
      g.p++; g.c = Math.round((g.c + o.gain)*10)/10;
      if (o.won){ g.w++; g.st++; g.bs = Math.max(g.bs, g.st); if (o.gain > g.best){ g.best = o.gain; g.bl = o.label; } } else g.st = 0;
      const wid = weekId(); if (!d.wk || d.wk.id !== wid) d.wk = { id: wid, g: {} };
      const wg = d.wk.g[s.game] = d.wk.g[s.game] || { p:0, w:0, c:0 }; wg.p++; if (o.won) wg.w++; wg.c = Math.round((wg.c + o.gain)*10)/10;
    }
    if (ranked){
      const g = gainsOf(s); const places = g.map((_, i) => placeOf(g, i));
      const nr = rateRound(s, me, places);
      if (nr){ d.r = d.r || {}; d.r[s.game] = { v: nr.v, n: nr.n }; st.lastRate = { rid: s.rid, d: nr.d, v: nr.v, game: s.game }; }
      const pts = seasonPts(s, me, g, places); addPts(d, s.game, pts); st.lastPts = { rid: s.rid, pts };
      const mid = monthId(); if (!d.mo || d.mo.id !== mid) d.mo = { id: mid, n: 0 }; d.mo.n++; // ranked rounds this month (café rankings)
      if (st.view === 'game') render();
    }
    d.lk = s.rid; d.at = Date.now();
    await ref.set(d);
  } catch(e){ console.warn('stats', e); }
}
// leaving a ranked round before it ends counts as last place
async function recordLeave(s){
  const me = myIdx(); if (me < 0 || !st.db || !st.uid || !s || !s.rid || s.phase === 'over' || humansIn(s).length < 2) return;
  try {
    const ref = st.db.doc('stats/'+st.uid); const snap = await ref.get();
    const d = snap.exists ? JSON.parse(JSON.stringify(snap.data())) : {};
    if (d.lk === s.rid) return;
    const places = s.players.map((_, i) => i === me ? s.players.length : 1);
    const nr = rateRound(s, me, places);
    if (nr){ d.r = d.r || {}; d.r[s.game] = { v: nr.v, n: nr.n }; }
    addPts(d, s.game, 0);
    const g = (d.g = d.g || {})[s.game]; if (g) g.st = 0;
    d.lk = s.rid; d.at = Date.now(); await ref.set(d);
  } catch(e){}
}
function rateNote(s){
  const lr = st.lastRate && st.lastRate.rid === s.rid ? st.lastRate : null, lp = st.lastPts && st.lastPts.rid === s.rid ? st.lastPts : null;
  if (!lr && !lp) return humansIn(s).length < 2 && s.phase === 'over' ? '<p class="small muted ratenote">Practice round: only games with 2 or more people count for rating and season points.</p>' : '';
  return `<p class="small ratenote">${lr ? `Rating ${lr.d >= 0 ? '+' : ''}${lr.d} → <b>${lr.v}</b>` : ''}${lr && lp ? ' · ' : ''}${lp ? `<b>+${lp.pts}</b> season point${lp.pts===1?'':'s'}` : ''}</p>`;
}

// ----- leaderboards -----
st.lb = { game:'all', type:'rating', fame:'best', stats:[], profiles:{}, loaded:false };
const LBT = [['rating','Rating'],['week','This week'],['season','This season'],['fame','Hall of Fame']];
const FAME = [['best','Biggest hand'],['streak','Longest streak'],['rounds','Most rounds'],['mastered','Games mastered']];
function lbSubscribe(){
  if (!st.db || st.lbSub) return; st.lbSub = true;
  st.db.collection('stats').onSnapshot(snap=>{ st.lb.stats = snap.docs.map(d=>({ id:d.id, ...d.data() })); st.lb.loaded = true; if (st.view==='lobby') render(); }, ()=>{});
  st.db.collection('profiles').onSnapshot(snap=>{ const m = {}; snap.docs.forEach(d=>{ const x = d.data(); m[d.id] = { name: String(x.name||'Player').slice(0,16), av: cleanAv(x.av), h: typeof x.h==='string' && /^[a-z0-9_]{3,15}$/.test(x.h) ? x.h : '' }; if (d.id===st.uid && !st.frMerged && Array.isArray(x.fr)){ st.frMerged = true; const add = x.fr.filter(u=>typeof u==='string' && !st.profile.fr.includes(u)); if (add.length){ st.profile.fr = [...st.profile.fr, ...add].slice(-80); ls('hp-profile', JSON.stringify(st.profile)); } } }); st.lb.profiles = m; if (st.view==='lobby') render(); }, ()=>{});
}
// Dragon = top 1% of qualified players in a game, with at least 1400
function dragonSet(game){
  const q = st.lb.stats.filter(d => d.r && d.r[game] && d.r[game].n >= 10).sort((a,b) => b.r[game].v - a.r[game].v);
  const k = Math.max(1, Math.ceil(q.length / 100)); return new Set(q.slice(0, k).filter(d => d.r[game].v >= 1400).map(d => d.id));
}
function lbRows(){
  const { game, type } = st.lb; const wid = weekId(), sid = seasonId(); const rows = [];
  const fr = st.lb.scope==='friends' ? new Set([...(st.profile.fr||[]), st.uid]) : null;
  const games = GAMES.filter(g=>g.ready).map(g=>g.id); const keysOf = o => game==='all' ? Object.keys(o||{}) : [game];
  const dragons = {}; games.forEach(g => dragons[g] = dragonSet(g));
  for (const d of st.lb.stats){
    if (fr && !fr.has(d.id)) continue;
    const prof = st.lb.profiles[d.id] || { name:'Player', av:null };
    let v, sub, show = true, badge = null;
    if (type==='rating'){
      const cand = (game==='all' ? games : [game]).map(g => ({ g, r: d.r && d.r[g] })).filter(x => x.r && x.r.n >= 10).sort((a,b) => b.r.v - a.r.v);
      if (!cand.length) continue; const top = cand[0];
      v = top.r.v; sub = `${game==='all' ? gname(top.g) + ' · ' : ''}${top.r.n} rated rounds`; badge = tierOf(v, dragons[top.g].has(d.id));
    } else if (type==='week' || type==='season'){
      const src = type==='week' ? (d.wp && d.wp.id===wid ? d.wp.g : null) : (d.sp && d.sp.id===sid ? d.sp.g : null);
      if (!src) continue; v = keysOf(src).reduce((a,k)=>a + (+src[k]||0), 0); sub = type==='week' ? 'this week' : 'this season'; show = keysOf(src).some(k => src[k] != null);
    } else {
      const gs0 = d.g || {}; const agg = { p:0, best:0, bl:'', bs:0 };
      keysOf(gs0).forEach(k=>{ const g = gs0[k]; if (!g) return; agg.p += +g.p||0; if ((+g.best||0) > agg.best){ agg.best = +g.best; agg.bl = String(g.bl||''); } agg.bs = Math.max(agg.bs, +g.bs||0); });
      const f = st.lb.fame;
      if (f==='best'){ v = agg.best; sub = agg.bl; show = agg.best > 0; }
      else if (f==='streak'){ v = agg.bs; sub = `${agg.p} rounds played`; show = agg.bs > 0; }
      else if (f==='rounds'){ v = agg.p; sub = 'all games'; show = agg.p > 0; }
      else { const m = games.filter(g => d.r && d.r[g] && d.r[g].n >= 10 && d.r[g].v >= 1250); v = m.length; sub = m.map(gname).join(', ') || 'Gold or higher in a game'; show = v > 0; }
    }
    if (show) rows.push({ id:d.id, prof, v, sub, badge });
  }
  rows.sort((a,b)=>b.v-a.v);
  return rows.slice(0, 25);
}
function myRankCard(){
  if (!st.db || !st.uid || !st.lb.loaded) return '';
  const d = st.lb.stats.find(x => x.id === st.uid) || {}; const games = GAMES.filter(g=>g.ready).map(g=>g.id);
  const chips = games.map(g => { const r = d.r && d.r[g]; if (!r) return `<span class="rkc muted">${gname(g)}: unrated</span>`;
    if (r.n < 10) return `<span class="rkc">${gname(g)}: ${r.v} <span class="muted">(${10 - r.n} more to place)</span></span>`;
    const t = tierOf(r.v, dragonSet(g).has(st.uid)); return `<span class="rkc"><i class="tier" style="--tc:${t[1]}">${t[0]}</i> ${gname(g)} ${r.v}</span>`; }).join('');
  const sp = d.sp && d.sp.id === seasonId() ? Object.values(d.sp.g||{}).reduce((a,b)=>a+b,0) : 0;
  const ends = seasonEnds().toLocaleDateString(undefined, { day:'numeric', month:'short' });
  return `<div class="myrank"><div class="small"><b>Season ${seasonId().slice(1)}</b> · ends ${esc(ends)} · you have <b>${sp}</b> season point${sp===1?'':'s'}</div><div class="rks">${chips}</div></div>`;
}
function lbHTML(){
  const rows = st.db ? lbRows() : []; const T = st.lb.type, F = st.lb.fame;
  const fmt = v => T==='rating' ? String(v) : T==='fame' ? (F==='best' ? (v>0?'+':'')+(Math.round(v*10)/10).toLocaleString()+' chips' : F==='streak' ? v+' in a row' : F==='rounds' ? v.toLocaleString()+' rounds' : v+' game'+(v===1?'':'s')) : v+' pts';
  const empty = st.db && st.lb.loaded && st.lb.scope==='friends' && !(st.profile.fr||[]).length ? 'No friends yet. Add friends by username in the Friends box above.' : !st.db ? 'Leaderboards switch on once you are signed in to this page.' : !st.lb.loaded ? 'Loading…' : T==='rating' ? 'Ratings show after 10 rated rounds in a game. Rated rounds need at least 2 people at the table.' : T==='fame' ? 'No results yet. Finish a round to get on the board.' : 'No season points yet. Play a round with at least one other person.';
  const help = T==='rating' ? 'Skill rating per game, from 1,000. Beat stronger players to climb faster. Bronze, Silver from 1,100, Gold from 1,250, Jade from 1,400, Dragon for the top 1%.'
    : T==='fame' ? 'All-time records. Every finished round counts here, including practice.'
    : 'Win a round: 3 pts (+1 or +2 for a big hand). Second place or breaking even: 1 pt. Only rounds with at least 2 people count. Leaving mid-round counts as last place.';
  return `<section class="panel lb" style="margin-top:24px" aria-label="Leaderboards">
    <div class="top" style="margin-bottom:6px"><h2>Leaderboards</h2>
      <div class="row lbg">${[['all','All games'],...GAMES.filter(g=>g.ready).map(g=>[g.id,g.name])].map(([k,n])=>`<button class="btn small" data-lbg="${k}" aria-pressed="${st.lb.game===k}">${n}</button>`).join('')}</div></div>
    ${myRankCard()}
    <div class="row lbs">${[['all','Everyone'],['friends','Friends']].map(([k,n])=>`<button class="btn small" data-lbs="${k}" aria-pressed="${st.lb.scope===k}">${n}${k==='friends'&&st.profile.fr.length?' ('+st.profile.fr.length+')':''}</button>`).join('')}</div>
    <div class="row lbt" role="tablist">${LBT.map(([k,n])=>`<button class="tab" role="tab" data-lbt="${k}" aria-selected="${T===k}">${n}</button>`).join('')}</div>
    ${T==='fame' ? `<div class="row lbf">${FAME.map(([k,n])=>`<button class="btn small" data-lbf="${k}" aria-pressed="${F===k}">${n}</button>`).join('')}</div>` : ''}
    ${rows.length ? `<ol class="lbl">${rows.map((r,i)=>`<li class="${r.id===st.uid?'me':''}"><span class="pos${i<3?' top'+i:''}">${i+1}</span>${avatarHTML(r.prof.av,36)}<span class="who"><b>${esc(r.prof.name)}${r.id===st.uid?' (you)':''}${r.badge?` <i class="tier" style="--tc:${r.badge[1]}">${r.badge[0]}</i>`:''}</b><span class="small muted">${esc(r.sub)}</span></span>${friendBtn(r.id)}<span class="val">${esc(fmt(r.v))}</span></li>`).join('')}</ol>` : `<p class="muted">${empty}</p>`}
    <p class="small muted" style="margin:10px 0 0">${help}</p>
  </section>`;
}
function profBind(on){
  on('#avtoggle','click',()=>{ st.showAv = !st.showAv; saveName(); render(); });
  on('[data-avi]','click',e=>{ const c = st.profile.av.k==='p' ? st.profile.av.c : 0; st.profile.av = { k:'p', i:+e.currentTarget.dataset.avi, c }; saveName(); saveProfile(); render(); });
  on('[data-avc]','click',e=>{ const i = st.profile.av.k==='p' ? st.profile.av.i : 0; st.profile.av = { k:'p', i, c:+e.currentTarget.dataset.avc }; saveName(); saveProfile(); render(); });
  on('#avfile','change',e=>{ const f = e.target.files && e.target.files[0]; if (f) uploadPhoto(f); });
  on('#nm','change',()=>{ saveName(); saveProfile(); });
  on('[data-lbg]','click',e=>{ st.lb.game = e.currentTarget.dataset.lbg; saveName(); render(); });
  on('[data-lbt]','click',e=>{ st.lb.type = e.currentTarget.dataset.lbt; saveName(); render(); });
  on('[data-lbf]','click',e=>{ st.lb.fame = e.currentTarget.dataset.lbf; saveName(); render(); });
}
