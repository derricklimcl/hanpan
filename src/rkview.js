// ===== Tile Rummy view =====
const RKCOL = ['#c62828','#1e5aa8','#d97706','#1d2433'];
const RKS = {};
function rkSVG(id){
  const k = RK.isJ(id) ? 'J' : RK.col(id)*13 + RK.numOf(id); if (RKS[k]) return RKS[k];
  let inner;
  if (RK.isJ(id)) inner = `<circle cx="20" cy="22" r="11" fill="none" stroke="#c62828" stroke-width="2.6"/><circle cx="16" cy="20" r="1.8" fill="#1d2433"/><circle cx="24" cy="20" r="1.8" fill="#1d2433"/><path d="M14 25 q6 6 12 0" stroke="#1d2433" stroke-width="2" fill="none"/><text x="20" y="46" font-size="9" text-anchor="middle" fill="#c62828" font-family="Nunito Sans,sans-serif" font-weight="800">JOKER</text>`;
  else { const c = RKCOL[RK.col(id)], n = RK.numOf(id); inner = `<text x="20" y="32" font-size="${n>=10?21:25}" text-anchor="middle" fill="${c}" font-family="Nunito Sans,sans-serif" font-weight="800">${n}</text><circle cx="20" cy="42" r="3.4" fill="${c}"/>`; }
  return RKS[k] = `<svg viewBox="0 0 40 54" aria-hidden="true"><rect x=".6" y=".6" width="38.8" height="52.8" rx="5" fill="#fbf6e9" stroke="#8a7a5a" stroke-width="1.1"/>${inner}</svg>`;
}
const rkTile = (id, o={}) => `<${o.btn?'button':'span'} class="rk ${o.cls||''}" ${o.btn?`data-rk="${id}" aria-pressed="${!!o.sel}" aria-label="${RK.tname(id)}"`:`title="${RK.tname(id)}"`}>${rkSVG(id)}</${o.btn?'button':'span'}>`;
function rkRules(){
  return `<details class="panel" style="margin-top:24px"><summary style="cursor:pointer;font-weight:800;min-height:28px">How Tile Rummy works</summary><div class="rules" style="margin-top:12px">
  <p><b>Tiles.</b> Numbers 1–13 in four colours, two of each, plus two jokers. Everyone starts with 14.</p>
  <p><b>Sets.</b> A run is 3 or more numbers in a row in one colour (no wrapping from 13 to 1). A group is 3 or 4 of the same number in different colours. A joker stands in for any tile.</p>
  <p><b>Your turn.</b> Put down at least one tile from your rack, or draw one. You can rearrange anything on the table, as long as every set is valid when you press Done. Tiles on the table can't go back to a rack.</p>
  <p><b>First meld.</b> Your first play must be worth 30 or more, using only tiles from your rack.</p>
  <p><b>Winning.</b> Empty your rack first. Everyone else pays the value of the tiles left in their rack (joker = 30). If the pool runs out and nobody can play, the lowest rack wins.</p></div></details>`;
}
function rkDraft(s, me){
  if (!st.rk || st.rk.seq !== s.seq) st.rk = { seq: s.seq, table: s.table.map(x=>x.slice()), rack: s.hands[me].slice(), played: [], sel: [] };
  return st.rk;
}
function rkView(s){
  const me = myIdx(); const myTurn = s.turn===me && s.phase==='play';
  const order = []; for (let i=1;i<s.n;i++) order.push(((me<0?0:me)+i)%s.n);
  const d = myTurn ? rkDraft(s, me) : null;
  const table = d ? d.table : s.table; const rack = d ? d.rack : (me>=0 ? s.hands[me] : []);
  const sel = new Set(d ? d.sel : []);
  if (st.rkSort==='num') rack.sort((a,b)=>RK.numOf(a)-RK.numOf(b)||RK.col(a)-RK.col(b)||a-b); else rack.sort((a,b)=>RK.isJ(a)-RK.isJ(b)||RK.col(a)-RK.col(b)||RK.numOf(a)-RK.numOf(b));
  const err = d ? (d.played.length ? RK.check(s, me, d.table, d.played) : null) : null;
  const seat = i => `<div class="seat ${s.turn===i&&s.phase!=='over'?'on':''}"><h3><span class="nmav">${pAv(s.players[i])}${esc(s.players[i].name)}${s.players[i].bot?' <span class="small muted">(computer)</span>':''}</span><span class="chips">${s.hands[i].length} tiles</span></h3>
     <div class="small muted">${s.opened[i]?'has melded':'not melded yet'} · chips ${s.chips[i]>0?'+':''}${s.chips[i]}</div>
     <div class="rkbacks">${s.hands[i].map(()=>'<i></i>').join('')}</div>
     ${st.online && isHost() && !s.players[i].bot && s.phase!=='over' ? `<button class="btn small" data-botify="${i}" style="min-height:32px;margin-top:6px">Let computer play for them</button>`:''}</div>`;
  const setBox = (set, i) => { const an = RK.analyze(set); const shown = an ? an.order : set;
    return `<div class="rkset ${an||!assist(s)?'':'bad'}">${shown.map(id=>rkTile(id,{btn:!!d && (s.opened[me] || d.played.includes(id)), sel:sel.has(id)})).join('')}${d&&sel.size?`<button class="rkdrop" data-rkdrop="${i}" aria-label="Move selected tiles here">+</button>`:''}</div>`; };
  let status;
  if (s.phase==='over') status = `${esc(s.players[s.result.winner].name)} wins the round.`;
  else if (myTurn) status = !s.opened[me] ? 'Your turn. Make a first meld worth 30+ from your rack, or draw.' : 'Your turn. Select tiles, then tap + on a set or New set. Press Done when every set is valid.';
  else status = `${esc(s.players[s.turn].name)} is thinking…`;
  return `<div class="wrap">
   <div class="top"><h2>Tile Rummy${st.online?` · room <span style="color:var(--gold)">${esc(st.code)}</span>`:' · practice'}</h2>
     <div class="row"><span class="small muted">Round ${s.round} · ${s.pool.length} in the pool</span><button class="btn" id="leave">Leave</button></div></div>
   <div class="ptable t-rk"><div class="opps">${order.map(seat).join('')}</div>
   <div class="rktable" aria-label="Table">${table.map(setBox).join('') || '<span class="muted">No sets on the table yet.</span>'}${d&&sel.size?'<button class="btn rknew" data-rkdrop="new">New set</button>':''}</div></div>
   <div class="status" role="status">${status}</div>
   ${me>=0?`<div class="rack ${myTurn?'on':''}" aria-label="Your rack">${rack.map(id=>rkTile(id,{btn:!!d, sel:sel.has(id)})).join('') || '<span class="muted">Empty</span>'}</div>
   ${d?`<div class="row" style="margin-top:12px">
     <button class="btn pri" id="rkdone" ${d.played.length && (!err || !assist(s)) ? '' : 'disabled'}>Done</button>
     <button class="btn gold" id="rkdraw">${s.pool.length?'Draw a tile':'Pass'}</button>
     <button class="btn" id="rkback" ${d.sel.some(x=>d.played.includes(x))?'':'disabled'}>Back to rack</button>
     <button class="btn" id="rkreset" ${d.played.length||d.table.length!==s.table.length?'':'disabled'}>Undo all</button>
     <button class="btn" id="rksort">Sort by ${st.rkSort==='num'?'colour':'number'}</button></div>
     <p class="small ${(assist(s)&&err)||st.rkErr?'err':'muted'}" style="min-height:1.5em">${st.rkErr ? esc(st.rkErr) : !assist(s) ? '' : err?esc(err):d.played.length?'Looks good. Press Done.':''}</p>`:`<div class="row" style="margin-top:12px"><button class="btn" id="rksort">Sort by ${st.rkSort==='num'?'colour':'number'}</button></div>`}`:''}
   <details class="panel" style="margin-top:16px"><summary style="cursor:pointer;font-weight:800;min-height:28px">Table talk</summary><ol class="log" id="log">${s.log.map(l=>`<li>${esc(l)}</li>`).join('')}</ol></details>
   ${rkRules()}
  </div>${s.phase==='over'?rkOver(s):''}`;
}
function rkOver(s){
  const r = s.result;
  return `<div class="modal"><div class="panel"><h2>${esc(s.players[r.winner].name)} wins</h2>${r.blocked?'<p class="muted">The pool ran out, so the lowest rack wins.</p>':''}
   <ul class="sc">${r.lines.map(l=>`<li><span>${esc(s.players[l.o].name)} · ${esc(l.why.join(', '))}</span><span>pays ${l.amt}</span></li>`).join('')}</ul>
   <h3 style="font-size:16px;margin-top:12px">Running total</h3><ul class="sc">${s.players.map((p,i)=>`<li><span>${esc(p.name)}</span><span class="chips">${s.chips[i]>0?'+':''}${s.chips[i]} chips</span></li>`).join('')}</ul>
   ${rateNote(s)}<div class="row" style="margin-top:14px">${isHost()?'<button class="btn pri" id="next">Deal next round</button>':'<span class="muted">Waiting for the host to deal…</span>'}<button class="btn" id="leave2">Leave</button></div></div></div>`;
}
function rkMove(target){
  const d = st.rk; if (!d || !d.sel.length) return;
  const moving = d.sel.slice();
  const s = gs(); const me = myIdx();
  // before the first meld, table tiles can't move
  const ok = moving.filter(x => d.rack.includes(x) || s.opened[me] || d.played.includes(x));
  d.rack = d.rack.filter(x => !ok.includes(x));
  d.table = d.table.map(set => set.filter(x => !ok.includes(x)));
  ok.forEach(x => { if (s.hands[me].includes(x) && !d.played.includes(x)) d.played.push(x); });
  if (target === 'new') d.table.push(ok); else d.table[+target].push(...ok);
  d.table = d.table.filter(set => set.length);
  d.sel = []; render();
}
function rkBind(on){
  on('[data-rk]','click',e=>{ st.rkErr=''; const d = st.rk; if (!d) return; const id=+e.currentTarget.dataset.rk; const i=d.sel.indexOf(id); if (i>=0) d.sel.splice(i,1); else d.sel.push(id); render(); });
  on('[data-rkdrop]','click',e=>{ st.rkErr=''; }); on('[data-rkdrop]','click',e=>rkMove(e.currentTarget.dataset.rkdrop));
  on('#rkback','click',()=>{ const d=st.rk; const back=d.sel.filter(x=>d.played.includes(x)); d.table=d.table.map(set=>set.filter(x=>!back.includes(x))).filter(set=>set.length); d.played=d.played.filter(x=>!back.includes(x)); d.rack.push(...back); d.sel=[]; render(); });
  on('#rkreset','click',()=>{ st.rk=null; render(); });
  on('#rksort','click',()=>{ st.rkSort = st.rkSort==='num'?'col':'num'; render(); });
  on('#rkdone','click',()=>{ const d=st.rk; const s0=gs(); const e0=RK.check(s0, myIdx(), d.table, d.played); if (e0){ st.rkErr = assist(s0) ? e0 : 'Not every set is valid yet, or your first meld is under 30.'; return render(); } st.rkErr=''; act({t:'commit', table:d.table, played:d.played}); });
  on('#rkdraw','click',()=>{ st.rk=null; act({t:'draw'}); });
}
