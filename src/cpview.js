// ===== Chinese Poker view =====
const CPROWS = [['front','Front',3],['middle','Middle',5],['back','Back',5]];
function cpDraft(s, me){
  if (!st.cp || st.cp.rid !== s.rid) st.cp = { rid: s.rid, rows:{front:[],middle:[],back:[]}, sel:new Set(), sent:false, err:'' };
  const d = st.cp; const hand = s.hands[me] || [];
  for (const k in d.rows) d.rows[k] = d.rows[k].filter(id => hand.includes(id));
  const placed = new Set([...d.rows.front, ...d.rows.middle, ...d.rows.back]);
  d.pool = hand.filter(id => !placed.has(id)).sort((a,b)=> st.sortBy==='suit' ? (B2.suit(a)-B2.suit(b)||a-b) : a-b);
  for (const id of [...d.sel]) if (!d.pool.includes(id)) d.sel.delete(id);
  return d;
}
const cpCard = (id, attr='', cls='') => `<button class="card pc ${cls}" ${attr} aria-label="${B2.cname(id)}">${pcardSVG(id)}</button>`;
const cpStatic = id => `<div class="card pc" title="${B2.cname(id)}">${pcardSVG(id)}</div>`;
function cpRowsHTML(set, small){
  return `<div class="cprows ${small?'sm':''}">${CPROWS.map(([k,lab])=>`<div class="cprow"><span class="cplab">${lab}<i>${esc(CP.describe(set[k]))}</i></span><div class="cpcards">${set[k].slice().sort((a,b)=>CP.pr(b)-CP.pr(a)).map(cpStatic).join('')}</div></div>`).join('')}</div>`;
}
function cpView(s){
  const me = myIdx(); const order = [];
  for (let i=1;i<s.n;i++) order.push(((me<0?0:me)+i)%s.n);
  const over = s.phase === 'over';
  const mySet = me>=0 ? s.sets[me] : null;
  const d = me>=0 && !over ? cpDraft(s, me) : null;
  const waiting = s.players.map((p,i)=>i).filter(i=>!s.sets[i]);
  const seat = i => `<div class="seat ${!s.sets[i]&&!over?'on':''}"><h3><span class="nmav">${pAv(s.players[i])}${esc(s.players[i].name)}${s.players[i].bot?' <span class="small muted">(computer)</span>':''}</span><span class="chips">${s.chips[i]>0?'+':''}${s.chips[i]}</span></h3>
     <div class="small muted">${over ? '' : s.sets[i] ? '<span class="pass" style="background:#2f6b4f;color:#fff">hands set</span>' : 'arranging…'}</div>
     ${over ? cpRowsHTML(s.sets[i], true) : `<div class="backs">${Array.from({length:13},()=>pbackHTML()).join('')}</div>`}
     ${st.online && isHost() && !s.players[i].bot && !over && !s.sets[i] ? `<button class="btn small" data-botify="${i}" style="min-height:32px;margin-top:6px">Let computer play for them</button>`:''}</div>`;
  let mine = '';
  if (me>=0 && (mySet || (d && d.sent))){
    const set = mySet || d.rows;
    mine = `<div class="status" role="status">${over?'Showdown.':'Your hands are set. Waiting for '+waiting.filter(i=>i!==me).map(i=>esc(s.players[i].name)).join(', ')+'…'}</div>${cpRowsHTML(set)}`;
  } else if (d){
    const full = d.rows.front.length===3 && d.rows.middle.length===5 && d.rows.back.length===5;
    const foul = assist(s) && full && CP.foul(d.rows.front, d.rows.middle, d.rows.back);
    const n = d.sel.size;
    mine = `<div class="status" role="status">${d.pool.length ? (n ? `Tap a row to put ${n===1?'that card':'those '+n+' cards'} there.` : 'Tap cards, then tap a row. Back must be strongest, front weakest.') : foul ? 'Foul: back must beat middle, and middle must beat front.' : 'Looks good. Lock in your hands when ready.'}</div>
     <div class="cprows">${CPROWS.map(([k,lab,cap])=>{ const cs = d.rows[k]; const room = cap-cs.length;
       return `<div class="cprow drop ${n&&room>=1?'can':''}" data-cprow="${k}" role="button" tabindex="0" aria-label="${lab} row, ${cs.length} of ${cap}"><span class="cplab">${lab} <b>${cs.length}/${cap}</b><i>${cs.length===cap&&assist(s)?esc(CP.describe(cs)):''}</i></span>
       <div class="cpcards">${cs.map(id=>cpCard(id,`data-cpback="${id}"`)).join('')}${Array.from({length:room},()=>'<span class="cpslot"></span>').join('')}</div></div>`; }).join('')}</div>
     <div class="cphand" aria-label="Your unplaced cards">${d.pool.map(id=>cpCard(id,`data-cpc="${id}" aria-pressed="${d.sel.has(id)}"`)).join('') || '<span class="muted small">All 13 cards placed.</span>'}</div>
     <div class="row" style="margin-top:12px">
       <button class="btn pri" id="cpgo" ${full&&!foul?'':'disabled'}>Lock in hands</button>
       ${assist(s)?'<button class="btn" id="cpauto">Auto arrange</button>':''}
       <button class="btn" id="cpclear" ${d.pool.length<13?'':'disabled'}>Clear rows</button>
       <button class="btn" id="b2sort">Sort by ${st.sortBy==='rank'?'suit':'rank'}</button>
     </div>
     <p class="err small" role="alert" style="min-height:1.2em">${esc(d.err||'')}</p>`;
  }
  return `<div class="wrap">
   <div class="top"><h2>Chinese Poker${st.online?` · room <span style="color:var(--gold)">${esc(st.code)}</span>`:' · practice'}</h2>
     <div class="row"><span class="small muted">Round ${s.round}</span><button class="btn" id="leave">Leave</button></div></div>
   <div class="ptable t-cp"><div class="opps">${order.map(seat).join('')}</div></div>
   <div class="me">
     <div class="cpme">${mine}</div>
     <div class="panel">
       ${me>=0?`<h3 style="font-size:18px">You <span class="small muted">· chips ${s.chips[me]>0?'+':''}${s.chips[me]}</span></h3>`:''}
       <h3 style="font-size:16px;margin-top:14px">Table talk</h3>
       <ol class="log" id="log">${s.log.map(l=>`<li>${esc(l)}</li>`).join('')}</ol>
     </div>
   </div>
   ${cpRules()}
  </div>${over?cpOver(s, me):''}`;
}
function cpOver(s, me){
  const r = s.result; const nm = i => esc(s.players[i].name);
  const sign = v => (v>0?'+':'')+v;
  const vs = r.pairs.filter(p => me<0 || p.i===me || p.j===me).map(p => {
    const flip = me>=0 && p.j===me; const a = flip?p.j:p.i, b = flip?p.i:p.j, v = flip?-p.v:p.v;
    const rows = p.rows.length ? p.rows.map((c,k)=>`${['F','M','B'][k]} ${(flip?-c:c)>0?'✓':(flip?-c:c)<0?'✗':'='}`).join(' · ') : '';
    return `<li><span>${nm(a)} vs ${nm(b)}${rows?' · '+rows:''}${p.note?' · '+esc(p.note):''}</span><span class="chips">${sign(v)}</span></li>`; }).join('');
  const best = Math.max(...r.gain);
  return `<div class="modal"><div class="panel cpover"><h2>${best>0?nm(r.winner)+' wins the round':'All square'}</h2>
   <div class="cpshow">${s.players.map((p,i)=>`<div class="cpsh ${i===me?'mine':''}"><h3><span class="nmav">${pAv(p)}${nm(i)}</span><span class="chips">${sign(r.gain[i])}</span></h3>${r.nat[i]?`<p class="small" style="color:var(--gold);margin:2px 0">${esc(r.nat[i].name)}</p>`:''}${cpRowsHTML(s.sets[i], true)}</div>`).join('')}</div>
   <h3 style="font-size:16px;margin-top:12px">${me>=0?'Your matchups':'Matchups'}</h3><ul class="sc">${vs}</ul>
   <h3 style="font-size:16px;margin-top:12px">Running total</h3><ul class="sc">${s.players.map((p,i)=>`<li><span>${nm(i)}</span><span class="chips">${sign(s.chips[i])} chips</span></li>`).join('')}</ul>
   ${rateNote(s)}<div class="row" style="margin-top:14px">${isHost()?'<button class="btn pri" id="next">Deal next round</button>':'<span class="muted">Waiting for the host to deal…</span>'}<button class="btn" id="leave2">Leave</button></div></div></div>`;
}
function cpRules(){
  return `<details class="panel" style="margin-top:24px"><summary style="cursor:pointer;font-weight:800;min-height:28px">How Chinese Poker works</summary>
  <div class="rules" style="margin-top:12px">
   <p><b>Arrange.</b> Everyone gets 13 cards and splits them into three poker hands: Front (3 cards), Middle (5) and Back (5). The Back must be at least as strong as the Middle, and the Middle at least as strong as the Front. All players arrange at the same time.</p>
   <p><b>Hand ranks.</b> Straight flush, four of a kind, full house, flush, straight, three of a kind, two pair, pair, high card. A front hand can only be high card, a pair or three of a kind. Aces are high, and A-2-3-4-5 is the lowest straight.</p>
   <p><b>Scoring.</b> You compare against every other player, row by row: 1 point for each row you win. Win all three against someone (a scoop) for 3 more.</p>
   <p><b>Bonuses.</b> Added when that row wins: front three of a kind +3; middle full house +2, four of a kind +8, straight flush +10; back four of a kind +4, straight flush +5.</p>
   <p><b>Naturals.</b> Some 13-card hands win automatically against normal hands: Dragon (2 through A) 13 points; six pairs, three flushes or three straights 3 points.</p>
  </div></details>`;
}
// host (or practice) applies submitted and computer arrangements
let cpTimer = null;
function cpPump(){
  const s = gs(); if (!s || s.game!=='cpoker' || s.phase!=='arrange' || !isHost()) return;
  clearTimeout(cpTimer);
  cpTimer = setTimeout(async ()=>{
    let cur = gs(); if (!cur || cur.game!=='cpoker' || cur.phase!=='arrange' || cur.rid!==s.rid) return;
    let changed = false;
    for (let i=0;i<cur.n;i++){
      if (cur.sets[i]) continue; const p = cur.players[i];
      let a = null;
      if (p.bot) a = CP.bot(cur, i);
      else if (st.online){ const sub = (st.cpSubs||{})[p.id]; if (sub && sub.rid===cur.rid) a = { t:'set', front:sub.front, middle:sub.middle, back:sub.back }; }
      if (!a) continue;
      try { cur = CP.apply(cur, i, a); changed = true; } catch(e){ console.warn('cp', e); }
    }
    if (changed){ cur.rid = s.rid; await commit(cur); }
  }, 700);
}
function cpWatch(){
  if (!st.online || !st.db || st.cpWatching === st.code) return;
  if (st.cpUnsub) st.cpUnsub();
  st.cpWatching = st.code; st.cpSubs = {};
  st.cpUnsub = st.db.collection('rooms/'+st.code+'/cp').onSnapshot(q=>{ q.docs.forEach(d=>{ st.cpSubs[d.id] = d.data(); }); cpPump(); }, e=>console.warn('cp subs', e));
}
async function cpSubmit(){
  const s = gs(); const me = myIdx(); const d = st.cp; if (!d || me<0) return;
  const set = { front:d.rows.front.slice(), middle:d.rows.middle.slice(), back:d.rows.back.slice() };
  const err = CP.check(s, me, set); if (err){ d.err = err; return render(); }
  d.err=''; d.sent = true; render();
  if (!st.online) return act({ t:'set', ...set });
  try { await st.db.doc('rooms/'+st.code+'/cp/'+st.me.id).set({ rid:s.rid, ...set, ts:Date.now() }); }
  catch(e){ d.sent=false; d.err = e?.code==='invalid_argument' ? 'Your access to this page is view-only, so you cannot play. Ask the owner to make you a Contributor or Editor.' : 'Could not send your hands. Try again.'; render(); }
}
function cpBind(on){
  const d = st.cp; if (!d) return;
  const put = k => { const cap = k==='front'?3:5; const room = cap - d.rows[k].length; const ids = [...d.sel];
    if (!ids.length) return; if (ids.length > room){ d.err = `${k[0].toUpperCase()+k.slice(1)} only has room for ${room} more.`; return render(); }
    d.rows[k].push(...ids); d.sel = new Set(); d.err=''; render(); };
  on('[data-cpc]','click',e=>{ const id=+e.currentTarget.dataset.cpc; d.sel.has(id)?d.sel.delete(id):d.sel.add(id); d.err=''; render(); });
  on('[data-cpback]','click',e=>{ e.stopPropagation(); if (d.sel.size) return put(e.currentTarget.closest('[data-cprow]').dataset.cprow); const id=+e.currentTarget.dataset.cpback; for (const k in d.rows) d.rows[k]=d.rows[k].filter(x=>x!==id); d.err=''; render(); });
  on('[data-cprow]','click',e=>put(e.currentTarget.dataset.cprow));
  on('[data-cprow]','keydown',e=>{ if (e.key==='Enter'||e.key===' '){ e.preventDefault(); put(e.currentTarget.dataset.cprow); } });
  on('#cpauto','click',()=>{ const s = gs(); const me = myIdx(); const a = CP.arrange(s.hands[me]); d.rows = { front:a.front, middle:a.middle, back:a.back }; d.sel = new Set(); d.err=''; render(); });
  on('#cpclear','click',()=>{ d.rows = {front:[],middle:[],back:[]}; d.sel=new Set(); d.err=''; render(); });
  on('#cpgo','click',cpSubmit);
}
