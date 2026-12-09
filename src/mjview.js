// ===== Mahjong view =====
const NUMZH = ['一','二','三','四','五','六','七','八','九'];
const BONUSZH = ['梅','蘭','菊','竹','春','夏','秋','冬','貓','鼠','雞','蜈'];
const DOTPOS = {1:[[20,27]],2:[[20,15],[20,39]],3:[[11,12],[20,27],[29,42]],4:[[12,15],[28,15],[12,39],[28,39]],5:[[12,13],[28,13],[20,27],[12,41],[28,41]],
  6:[[12,12],[28,12],[12,27],[28,27],[12,42],[28,42]],7:[[10,9],[20,14],[30,19],[12,32],[28,32],[12,45],[28,45]],8:[[12,9],[28,9],[12,21],[28,21],[12,33],[28,33],[12,45],[28,45]],
  9:[[10,12],[20,12],[30,12],[10,27],[20,27],[30,27],[10,42],[20,42],[30,42]]};
const TSVG = {};
function tileSVG(id){
  const t = MJ.type(id); if (TSVG[t]) return TSVG[t];
  const o = ['<svg viewBox="0 0 40 54" aria-hidden="true"><rect x=".6" y=".6" width="38.8" height="52.8" rx="5" fill="#fbf6e9" stroke="#8a7a5a" stroke-width="1.1"/><rect x="1" y="47" width="38" height="6" rx="3" fill="#2f8f5f" opacity=".85"/>'];
  const T = (x,y,s,c,ch) => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" fill="${c}" font-family="'Noto Serif TC',serif" font-weight="700">${ch}</text>`;
  if (t < 9){ o.push(T(20,22,17,'#1b2a52',NUMZH[t]), T(20,43,17,'#c1272d','萬')); }
  else if (t < 18){ const n = t-8, r = n===1?11:n===2?7:n<=6?6:4.6; const cols=['#1e5aa8','#2f8f5f','#c1272d'];
    DOTPOS[n].forEach(([x,y],i)=>{ const c = n===1?'#c1272d':cols[(i+n)%3]; o.push(`<circle cx="${x}" cy="${y*0.86+1}" r="${r}" fill="none" stroke="${c}" stroke-width="${r>6?2.6:2}"/><circle cx="${x}" cy="${y*0.86+1}" r="${r*0.38}" fill="${c}"/>`); }); }
  else if (t < 27){ const n = t-17;
    if (n===1){ o.push('<path d="M20 40 C 10 34 10 18 20 8 C 30 18 30 34 20 40Z" fill="#2f8f5f"/><path d="M20 40 V12" stroke="#fbf6e9" stroke-width="1.6"/><path d="M20 26 l-6 -5 M20 32 l6 -5 M20 20 l-5 -4" stroke="#fbf6e9" stroke-width="1.3"/><circle cx="20" cy="9" r="3" fill="#c1272d"/>'); }
    else DOTPOS[n].forEach(([x,y],i)=>{ const red = (n===5||n===7||n===9) && i===Math.floor(DOTPOS[n].length/2); const h = n<=4?14:n<=6?11:9; o.push(`<rect x="${x-2.6}" y="${y*0.86+1-h/2}" width="5.2" height="${h}" rx="2.2" fill="${red?'#c1272d':'#2f8f5f'}"/><line x1="${x-2.6}" x2="${x+2.6}" y1="${y*0.86+1}" y2="${y*0.86+1}" stroke="#fbf6e9" stroke-width=".8"/>`); }); }
  else if (t < 31){ o.push(T(20,35,25,'#1b2a52','東南西北'[t-27])); }
  else if (t === 31){ o.push('<rect x="8" y="8" width="24" height="33" rx="2" fill="none" stroke="#1e5aa8" stroke-width="2.6"/><rect x="12" y="12" width="16" height="25" rx="1" fill="none" stroke="#1e5aa8" stroke-width="1"/>'); }
  else if (t === 32) o.push(T(20,35,25,'#2f8f5f','發'));
  else if (t === 33) o.push(T(20,35,25,'#c1272d','中'));
  else { const k = t-34; const c = k<4?'#c1272d':k<8?'#1e5aa8':'#8a5a12'; o.push(T(20,32,22,c,BONUSZH[k])); if (k<8) o.push(`<text x="34" y="12" font-size="9" text-anchor="middle" fill="${c}" font-family="sans-serif" font-weight="700">${k%4+1}</text>`); }
  o.push('</svg>');
  return TSVG[t] = o.join('');
}
const TBACK = '<svg viewBox="0 0 40 54" aria-hidden="true"><rect x=".6" y=".6" width="38.8" height="52.8" rx="5" fill="#2f8f5f" stroke="#1d5c3c"/><rect x="4" y="4" width="32" height="46" rx="3" fill="none" stroke="#fbf6e9" stroke-opacity=".35"/></svg>';
const tileHTML = (id, o={}) => `<${o.btn?'button':'span'} class="tile ${o.cls||''}" ${o.btn?`data-tid="${id}" aria-label="${MJ.iname(id)}" aria-pressed="${!!o.sel}"`:`title="${MJ.iname(id)}"`}>${tileSVG(id)}</${o.btn?'button':'span'}>`;
const tback = () => `<span class="tile">${TBACK}</span>`;
const meldHTML = m => `<span class="meld">${m.tiles.map((id,i)=> (m.k==='kong' && !m.open && (i===0||i===3)) ? tback() : tileHTML(id)).join('')}</span>`;

function mjRules(v){
  const V = MJ.VARIANTS[v||'my'];
  const common = `<p><b>Goal.</b> Make a complete hand: ${v==='tw'?'five sets and a pair from 16 tiles plus the winning tile':'four sets and a pair (14 tiles)'}. A set is a pung (three alike), a kong (four alike) or a chow (a run of three in one suit).</p>
   <p><b>Turn.</b> Draw a tile, then discard one. Anyone can call Pung or Kong on a discard; only the next player can call Chow. A winning call beats everything.${V.flowers?' Flowers'+(V.animals?' and animals':'')+' are set aside and replaced automatically.':''}</p>`;
  const sc = {
    hk: `<p><b>Scoring (faan).</b> Minimum 3 faan to win, limit 13. Self-drawn 1, concealed hand 1, all chows 1, all pungs 3, half flush 3, full flush 7, dragon / seat wind / round wind pung 1 each, little three dragons 5, big three dragons 8, little four winds 6, big four winds 13, all honors 10, thirteen orphans 13, own flower or season 1 each, no flowers 1, all four flowers 2.</p><p><b>Paying.</b> 3 faan = 1 chip, 4 = 2, 5 = 3, 6 = 4, 7 = 6, 8 = 8, up to 48 at the limit. On a discard the discarder pays double and the others single. Self-drawn: everyone pays double.</p>`,
    my: `<p><b>Scoring (tai).</b> Minimum 1 tai, capped at 5. Own flower or season 1 each, each animal 1, full set of flowers 1, no flowers 1, dragon / seat wind / round wind pung 1, self-drawn 1, all chows 1, all pungs 2, half flush 2, full flush 4, little three dragons 2, seven pairs 1; big three dragons, four winds, all honors and thirteen orphans go straight to 5.</p><p><b>Animal bites.</b> Holding Cat + Mouse, or Rooster + Centipede, collects 1 chip from everyone on the spot.</p><p><b>Paying.</b> 1 tai = 1 chip, doubling each tai (5 tai = 16). Discarder pays double, others single; self-drawn, everyone pays double.</p>`,
    tw: `<p><b>Scoring (tai).</b> No minimum. Dealer 1, self-drawn 1, concealed 1 (concealed self-drawn 3), own flower or season 1 each, all four flowers or seasons 1 each, dragon / seat / round wind pung 1, all chows 2, all pungs 4, half flush 4, full flush 8, three concealed pungs 2, little three dragons 4, big three dragons 8, little four winds 8, big four winds 16, all honors 16. The last 16 tiles of the wall are not played.</p><p><b>Paying.</b> 2 chips base + 1 per tai. The discarder pays alone; on a self-draw everyone pays.</p>`,
    riichi: `<p><b>Riichi.</b> With a closed hand one tile from ready, you can declare Riichi (1,000-point stick) for 1 han; after that you discard whatever you draw. You need at least one yaku to win: riichi, closed self-draw, all simples, pinfu, dragon or value-wind triplet, half or full flush, all triplets, seven pairs and more. Dora add han but are not a yaku.</p><p><b>Furiten.</b> You cannot win on a discard if one of your waiting tiles is in your own discards.</p><p><b>Points.</b> Everyone starts with 25,000. Standard han and fu table with mangan (8,000 / 12,000 dealer) from 5 han; yakuman 32,000. Draw: tenpai players split 3,000 from the others.</p>`,
  }[v||'my'];
  return `<details class="panel" style="margin-top:24px"><summary style="cursor:pointer;font-weight:800;min-height:28px">How ${V.name} mahjong works here</summary><div class="rules" style="margin-top:12px">${common}${sc}<p class="small muted">House rules are simplified in places (no robbing the kong; dealer stays after a draw).</p></div></details>`;
}

function mjView(s){
  const me = myIdx(); const V = MJ.VARIANTS[s.v]; const base = me>=0?me:0;
  const rel = k => (base+k)%4; // 0 me (bottom), 1 right, 2 across, 3 left
  const pts = i => s.v==='riichi' ? s.chips[i].toLocaleString() : (s.chips[i]>0?'+':'')+s.chips[i];
  const windC = i => '東南西北'[MJ.seatWind(s,i)];
  const lastId = s.last ? s.last.id : null;
  const so = me>=0 ? MJ.selfOptions(s, me) : null;
  let status = '', actions = '';
  if (s.phase==='over') status = s.result.draw ? 'Draw.' : `${esc(s.players[s.result.winner].name)} wins.`;
  else if (s.phase==='claim'){
    const cl = s.claim; const asked = cl.q[cl.i];
    if (asked && asked.p===me){
      const opts = MJ.claimOptions(s, me, cl.tile, cl.from);
      status = `${esc(s.players[cl.from].name)} discarded ${esc(MJ.iname(cl.tile))}. Call it?`;
      actions = `<div class="claim">${tileHTML(cl.tile,{cls:'big'})}<div class="row">${opts.map(o=> o.k==='ron'?`<button class="btn gold" data-mj="ron">${s.v==='riichi'?'Ron':'Mahjong!'} (${o.w.total} ${V.unit})</button>`:
        o.k==='chow'?`<button class="btn" data-mj="chow" data-st="${o.st}">Chow ${[0,1,2].map(d=>MJ.num(o.st+d)).join('-')}</button>`:`<button class="btn pri" data-mj="${o.k}">${o.k==='pung'?'Pung':'Kong'}</button>`).join('')}<button class="btn" data-mj="pass">Pass</button></div></div>`;
    } else status = `${esc(s.players[cl.from].name)} discarded ${esc(MJ.iname(cl.tile))}…`;
  }
  else if (s.turn===me){
    const sel = st.mjSel != null && s.hands[me].includes(st.mjSel) ? st.mjSel : null;
    status = so.forced!=null ? 'Riichi: discard the tile you drew, unless it wins.' : sel==null ? 'Your turn. Tap a tile, then tap it again to discard.' : `Discard ${esc(MJ.iname(sel))}?`;
    actions = `<div class="row">${so.tsumo?`<button class="btn gold" data-mj="tsumo">${s.v==='riichi'?'Tsumo':'Mahjong!'} (${so.tsumo.total} ${V.unit})</button>`:''}
      ${so.kongs.map(k=>`<button class="btn" data-mj="kong" data-tt="${k.t}">Kong ${esc(MJ.tname(k.t))}</button>`).join('')}
      <button class="btn pri" data-mj="discard" ${sel==null?'disabled':''}>Discard</button>
      ${so.riichi.length?`<button class="btn" data-mj="riichi" ${sel!=null&&so.riichi.includes(sel)?'':'disabled'}>Riichi</button>`:''}</div>`;
  }
  else status = `${esc(s.players[s.turn].name)}'s turn`;
  const side = k => { const i = rel(k);
    const pond = `<div class="pond">${s.discards[i].map(id=>tileHTML(id,{cls:id===lastId?'lastd':''})).join('')}</div>`;
    const hidden = k===0 ? '' : `<span class="hid">${s.hands[i].map(()=>tback()).join('')}</span>`;
    const open = s.melds[i].map(meldHTML).join('') + (s.flowers[i].length?`<span class="fl">${s.flowers[i].map(id=>tileHTML(id)).join('')}</span>`:'');
    return `<div class="side s${k}">${pond}<div class="edge">${hidden}${open?`<div class="open">${open}</div>`:''}</div></div>`; };
  const plate = k => { const i = rel(k); return `<div class="plate p${k} ${s.turn===i&&s.phase!=='over'?'on':''}"><span class="wind">${windC(i)}</span>${pAv(s.players[i],20)}<span class="pn">${k===0?'You':esc(s.players[i].name)}</span><span class="pp">${pts(i)}${s.riichi[i]?' · R':''}</span></div>`; };
  const dora = s.v==='riichi' ? `<div class="dora">${s.doraInd.slice(0,1+s.kongs).map(id=>tileHTML(id)).join('')}</div>` : '';
  const myHand = me>=0 ? s.hands[me] : [];
  const drawn = me>=0 && s.turn===me && s.phase==='discard' && s.drawn!=null && myHand.includes(s.drawn) ? s.drawn : null;
  const handTiles = myHand.filter(id=>id!==drawn);
  const canTap = me>=0 && s.turn===me && s.phase==='discard';
  const tt = id => tileHTML(id,{btn:canTap, sel:st.mjSel===id, cls:(so&&so.forced!=null&&id!==so.forced)?'dim':''});
  const waitsNow = assist(s) && me>=0 && s.phase!=='over' && !(s.turn===me&&s.phase==='discard') ? MJ.waits(s, me) : [];
  const botBtns = st.online && isHost() && s.phase!=='over' ? [1,2,3].map(rel).filter(i=>!s.players[i].bot).map(i=>`<button class="btn small" data-botify="${i}" style="min-height:32px">Let computer play for ${esc(s.players[i].name)}</button>`).join('') : '';
  return `<div class="wrap mj">
   <div class="top"><h2>${V.name} mahjong${st.online?` · room <span style="color:var(--gold)">${esc(st.code)}</span>`:' · practice'}</h2><span class="small muted" style="flex-basis:100%;order:3">${MJ.WINDS[s.roundWind]} round · hand ${s.round}${me>=0?' · you sit '+MJ.WINDS[MJ.seatWind(s,me)]:''}</span>
     <div class="row">${botBtns}<button class="btn" id="leave">Leave</button></div></div>
   <div class="mtable" aria-label="Mahjong table">
     ${[2,1,3,0].map(side).join('')}
     <div class="center">${[0,1,2,3].map(plate).join('')}
       <div class="mid"><b class="rw">${'東南西北'[s.roundWind]}</b><span><b>${Math.max(0,s.wall.length-(V.reserve||0))}</b> tiles left</span>${dora}${s.pot?`<span>Pot ${s.pot}</span>`:''}</div>
     </div>
   </div>
   ${me>=0?`<div class="mybar">
     <div class="status" role="status">${status}${waitsNow.length?` <span class="small muted">· waiting on ${waitsNow.map(t=>esc(MJ.tname(t))).join(', ')}</span>`:''}</div>
     ${actions}
     <div class="mhand ${s.turn===me&&s.phase!=='over'?'on':''}" aria-label="Your hand">${handTiles.map(tt).join('')}${drawn!=null?`<span class="gap"></span>${tt(drawn)}`:''}</div>
   </div>`:`<div class="status">${status}</div>${actions}`}
   <details class="panel" style="margin-top:16px"><summary style="cursor:pointer;font-weight:800;min-height:28px">Table talk</summary><ol class="log" id="log">${s.log.map(l=>`<li>${esc(l)}</li>`).join('')}</ol></details>
   ${mjRules(s.v)}
  </div>${s.phase==='over'?mjOver(s):''}`;
}
function mjOver(s){
  const r = s.result, V = MJ.VARIANTS[s.v];
  const pts = i => s.v==='riichi' ? s.chips[i].toLocaleString()+' pts' : (s.chips[i]>0?'+':'')+s.chips[i]+' chips';
  let body;
  if (r.draw) body = `<p>The wall ran out with no winner.${r.tenpai&&r.tenpai.length&&r.tenpai.length<4?' Ready hands: '+r.tenpai.map(i=>esc(s.players[i].name)).join(', ')+'.':''}</p>`;
  else {
    const w = r.winner;
    body = `<div class="mrow" style="margin:8px 0">${s.melds[w].map(meldHTML).join('')}${s.hands[w].map(id=>tileHTML(id)).join('')}${s.flowers[w].map(id=>tileHTML(id)).join('')}</div>
     <ul class="sc">${r.w.items.map(x=>`<li><span>${esc(x[0])}</span><span>${x[1]}</span></li>`).join('')}<li><b>Total</b><b>${r.w.total} ${V.unit}${r.w.capped?' (limit)':''}${r.w.fu?` · ${r.w.fu} fu`:''}${r.w.label?' · '+r.w.label:''}</b></li></ul>
     <ul class="sc" style="margin-top:10px">${r.pay.map((v,i)=>v?`<li><span>${esc(s.players[i].name)}${i===r.from?' (discarded it)':''}</span><span>pays ${v.toLocaleString()}</span></li>`:'').join('')}${r.pot?`<li><span>Riichi sticks</span><span>+${r.pot}</span></li>`:''}</ul>`;
  }
  return `<div class="modal"><div class="panel" style="max-width:640px"><h2>${r.draw?'Draw':esc(s.players[r.winner].name)+(r.from==null?' wins by self-draw':' wins')}</h2>${body}
   <h3 style="font-size:16px;margin-top:12px">Running total</h3><ul class="sc">${s.players.map((p,i)=>`<li><span>${esc(p.name)}</span><span class="chips">${pts(i)}</span></li>`).join('')}</ul>
   <div class="row" style="margin-top:14px">${isHost()?'<button class="btn pri" id="next">Deal next hand</button>':'<span class="muted">Waiting for the host to deal…</span>'}<button class="btn" id="leave2">Leave</button></div></div></div>`;
}
