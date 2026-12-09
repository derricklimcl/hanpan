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
async function recordStats(s){
  const me = myIdx(); if (me < 0 || !st.db || !st.uid || !s.rid) return;
  const o = roundOutcome(s, me); if (!o) return;
  const ref = st.db.doc('stats/'+st.uid);
  try {
    const snap = await ref.get();
    const d = snap.exists ? JSON.parse(JSON.stringify(snap.data())) : {};
    if (d.lk === s.rid) return;
    d.g = d.g || {}; const g = d.g[s.game] = d.g[s.game] || { p:0, w:0, c:0, best:0, bl:'', st:0, bs:0 };
    g.p++; g.c = Math.round((g.c + o.gain)*10)/10;
    if (o.won){ g.w++; g.st++; g.bs = Math.max(g.bs, g.st); if (o.gain > g.best){ g.best = o.gain; g.bl = o.label; } } else g.st = 0;
    const wid = weekId(); if (!d.wk || d.wk.id !== wid) d.wk = { id: wid, g: {} };
    const wg = d.wk.g[s.game] = d.wk.g[s.game] || { p:0, w:0, c:0 }; wg.p++; if (o.won) wg.w++; wg.c = Math.round((wg.c + o.gain)*10)/10;
    d.lk = s.rid; d.at = Date.now();
    await ref.set(d);
  } catch(e){ console.warn('stats', e); }
}

// ----- leaderboards -----
st.lb = { game:'all', type:'earn', stats:[], profiles:{}, loaded:false };
const LBT = [['earn','Top earners'],['week','This week'],['rate','Win rate'],['best','Biggest hand'],['streak','Win streak']];
function lbSubscribe(){
  if (!st.db || st.lbSub) return; st.lbSub = true;
  st.db.collection('stats').onSnapshot(snap=>{ st.lb.stats = snap.docs.map(d=>({ id:d.id, ...d.data() })); st.lb.loaded = true; if (st.view==='lobby') render(); }, ()=>{});
  st.db.collection('profiles').onSnapshot(snap=>{ const m = {}; snap.docs.forEach(d=>{ const x = d.data(); m[d.id] = { name: String(x.name||'Player').slice(0,16), av: cleanAv(x.av), h: typeof x.h==='string' && /^[a-z0-9_]{3,15}$/.test(x.h) ? x.h : '' }; if (d.id===st.uid && !st.frMerged && Array.isArray(x.fr)){ st.frMerged = true; const add = x.fr.filter(u=>typeof u==='string' && !st.profile.fr.includes(u)); if (add.length){ st.profile.fr = [...st.profile.fr, ...add].slice(-80); ls('hp-profile', JSON.stringify(st.profile)); } } }); st.lb.profiles = m; if (st.view==='lobby') render(); }, ()=>{});
}
function lbRows(){
  const { game, type } = st.lb; const wid = weekId(); const rows = [];
  const fr = st.lb.scope==='friends' ? new Set([...(st.profile.fr||[]), st.uid]) : null;
  for (const d of st.lb.stats){
    if (fr && !fr.has(d.id)) continue;
    const gs0 = d.g || {}; const keys = game==='all' ? Object.keys(gs0) : [game];
    const agg = { p:0, w:0, c:0, best:0, bl:'', bs:0 };
    keys.forEach(k=>{ const g = gs0[k]; if (!g) return; agg.p+=+g.p||0; agg.w+=+g.w||0; agg.c+=+g.c||0; if ((+g.best||0) > agg.best){ agg.best=+g.best; agg.bl=String(g.bl||''); } agg.bs=Math.max(agg.bs, +g.bs||0); });
    const wk = { p:0, w:0, c:0 };
    if (d.wk && d.wk.id===wid) (game==='all'?Object.keys(d.wk.g||{}):[game]).forEach(k=>{ const g=(d.wk.g||{})[k]; if (g){ wk.p+=+g.p||0; wk.w+=+g.w||0; wk.c+=+g.c||0; } });
    const prof = st.lb.profiles[d.id] || { name:'Player', av:null };
    let v, sub, show = true;
    if (type==='earn'){ v = agg.c; sub = `${agg.p} round${agg.p===1?'':'s'}`; show = agg.p>0; }
    else if (type==='week'){ v = wk.c; sub = `${wk.p} round${wk.p===1?'':'s'} this week`; show = wk.p>0; }
    else if (type==='rate'){ v = agg.p ? agg.w/agg.p : 0; sub = `${agg.w} of ${agg.p} rounds`; show = agg.p>=10; }
    else if (type==='best'){ v = agg.best; sub = agg.bl; show = agg.best>0; }
    else { v = agg.bs; sub = `${agg.p} round${agg.p===1?'':'s'}`; show = agg.bs>0; }
    if (show) rows.push({ id:d.id, prof, v, sub });
  }
  rows.sort((a,b)=>b.v-a.v);
  return rows.slice(0, 25);
}
function lbHTML(){
  const rows = st.db ? lbRows() : [];
  const fmt = v => st.lb.type==='rate' ? Math.round(v*100)+'%' : st.lb.type==='streak' ? v+' in a row' : (v>0&&st.lb.type!=='best'?'+':'')+(Math.round(v*10)/10).toLocaleString()+' chips';
  const empty = st.db && st.lb.loaded && st.lb.scope==='friends' && !(st.profile.fr||[]).length ? 'No friends yet. Add friends by username in the Friends box above.' : !st.db ? 'Leaderboards switch on once you are signed in to this page.' : !st.lb.loaded ? 'Loading…' : st.lb.type==='rate' ? 'Win rate shows players with at least 10 rounds.' : 'No results yet. Finish a round to get on the board.';
  return `<section class="panel lb" style="margin-top:24px" aria-label="Leaderboards">
    <div class="top" style="margin-bottom:6px"><h2>Leaderboards</h2>
      <div class="row lbg">${[['all','All games'],...GAMES.filter(g=>g.ready).map(g=>[g.id,g.name])].map(([k,n])=>`<button class="btn small" data-lbg="${k}" aria-pressed="${st.lb.game===k}">${n}</button>`).join('')}</div></div>
    <div class="row lbs">${[['all','Everyone'],['friends','Friends']].map(([k,n])=>`<button class="btn small" data-lbs="${k}" aria-pressed="${st.lb.scope===k}">${n}${k==='friends'&&st.profile.fr.length?' ('+st.profile.fr.length+')':''}</button>`).join('')}</div>
    <div class="row lbt" role="tablist">${LBT.map(([k,n])=>`<button class="tab" role="tab" data-lbt="${k}" aria-selected="${st.lb.type===k}">${n}</button>`).join('')}</div>
    ${rows.length ? `<ol class="lbl">${rows.map((r,i)=>`<li class="${r.id===st.uid?'me':''}"><span class="pos${i<3?' top'+i:''}">${i+1}</span>${avatarHTML(r.prof.av,36)}<span class="who"><b>${esc(r.prof.name)}${r.id===st.uid?' (you)':''}</b><span class="small muted">${esc(r.sub)}</span></span>${friendBtn(r.id)}<span class="val">${esc(fmt(r.v))}</span></li>`).join('')}</ol>` : `<p class="muted">${empty}</p>`}
    <p class="small muted" style="margin:10px 0 0">Every finished round counts, including games against the computer. Chips from Riichi count as 1 per 1,000 points.</p>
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
}
