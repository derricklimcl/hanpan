// ===== Extras: sound effects, room chat, turn timer, friends =====

// ----- sound -----
const SND = { on: ls('hp-sound') !== '0', ctx: null };
function actx(){
  if (!SND.ctx){ const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { SND.ctx = new C(); } catch(e){ return null; } }
  if (SND.ctx.state === 'suspended') SND.ctx.resume().catch(()=>{});
  return SND.ctx;
}
document.addEventListener('pointerdown', ()=>{ if (SND.on) actx(); }, { passive: true });
function sNoise(ctx, dur){ const b = ctx.createBuffer(1, Math.max(1, Math.ceil(ctx.sampleRate*dur)), ctx.sampleRate); const d = b.getChannelData(0); for (let i=0;i<d.length;i++) d[i] = (Math.random()*2-1) * Math.pow(1 - i/d.length, 3); const s = ctx.createBufferSource(); s.buffer = b; return s; }
function sBurst(ctx, t, { dur=.06, freq=2500, q=1, type='bandpass', gain=.5 } = {}){ const s = sNoise(ctx, dur), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain; s.connect(f); f.connect(g); g.connect(ctx.destination); s.start(t); }
function sTone(ctx, t, { f=880, dur=.2, gain=.15, type='sine', attack=.005, slide=0 } = {}){ const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f*slide), t+dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t+attack); g.gain.exponentialRampToValueAtTime(0.0001, t+dur); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t+dur+.05); }
// hard tile knock: a short impulse ringing through a few resonant modes, plus a table thump
function sClack(ctx, t, { pitch=1, gain=1, thump=.3 } = {}){
  const j = () => .96 + Math.random()*.08;
  [[1250,14,1],[2700,18,.7],[4300,22,.45]].forEach(([f,q,m])=>sBurst(ctx, t, { dur:.008, freq:f*pitch*j(), q, gain:gain*m*5 }));
  sBurst(ctx, t, { dur:.006, freq:5200, q:.7, gain:.3*gain });
  if (thump) sTone(ctx, t, { f:150*pitch, dur:.06, gain:thump*gain, slide:.6, attack:.001 });
}
function sGong(ctx, t, base=98, gain=.16){ [[1,1],[1.5,.6],[2,.45],[2.76,.3]].forEach(([r,m])=>sTone(ctx, t, { f:base*r, dur:2.2-r*.3, gain:gain*m, type:r===1?'triangle':'sine', attack:.01 })); }
function sTaiko(ctx, t, gain=.6){ gain *= .8; sTone(ctx, t, { f:72, dur:.55, gain, slide:.6, attack:.002 }); sTone(ctx, t, { f:140, dur:.15, gain:gain*.4, slide:.5, attack:.001 }); sBurst(ctx, t, { dur:.06, freq:400, q:.6, type:'lowpass', gain:gain*.9 }); }
function sMarimba(ctx, t, notes, gain=.1, step=.06){ notes.forEach((f,i)=>{ sTone(ctx, t+i*step, { f, dur:.5, gain, attack:.002 }); sTone(ctx, t+i*step, { f:f*4, dur:.08, gain:gain*.25, attack:.001 }); }); }
// the caller says it out loud, like at a real table
function sayCall(text){ try { if (!SND.on || !window.speechSynthesis || !text) return; const u = new SpeechSynthesisUtterance(text); u.rate = 1.15; u.pitch = 1.05; u.volume = .9; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch(e){} }
function sfx(k, delay=0){
  if (!SND.on) return; const ctx = actx(); if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + .01 + delay;
  switch (k){
    case 'card': sBurst(ctx, t, { dur:.045, freq:3200, q:.7, gain:.8 }); sBurst(ctx, t+.01, { dur:.08, freq:1100, q:.8, gain:.45 }); break;
    case 'hwatu': // thick hwatu cards slapped onto the mat
      sBurst(ctx, t, { dur:.05, freq:2000, q:.6, gain:1 }); sTone(ctx, t, { f:150, dur:.09, gain:.35, slide:.5, attack:.001 }); sBurst(ctx, t+.006, { dur:.1, freq:700, q:.7, gain:.5 }); break;
    case 'tile': // tile set down on the table, then settles
      sClack(ctx, t, { gain:1, thump:.35 }); sClack(ctx, t+.032, { pitch:1.07, gain:.3, thump:0 }); break;
    case 'shuffle': for (let i=0;i<16;i++) sBurst(ctx, t + i*.032 + Math.random()*.012, { dur:.035, freq:2200+Math.random()*1800, q:.6, gain:.32 }); break;
    case 'tileshuffle': // washing the tiles: lots of clacks over a low rumble
      for (let i=0;i<55;i++){ const d = Math.random()*1.6; sClack(ctx, t+d, { pitch:.8+Math.random()*.45, gain:.2+Math.random()*.45, thump:Math.random()<.3?.2:0 }); }
      for (let i=0;i<6;i++) sBurst(ctx, t+i*.27, { dur:.35, freq:260, q:.5, type:'lowpass', gain:.35 }); break;
    case 'chip': [0,.07,.15].forEach((d,i)=>{ sTone(ctx, t+d, { f:3100+i*280, dur:.16, gain:.08, attack:.001 }); sTone(ctx, t+d, { f:5200+i*190, dur:.09, gain:.04, attack:.001 }); }); break;
    case 'win': [523,659,784,1047].forEach((f,i)=>sTone(ctx, t+i*.1, { f, dur:.4, gain:.12, type:'triangle' })); sfx('chip', delay+.45); break;
    case 'turn': sTone(ctx, t, { f:880, dur:.25, gain:.07 }); sTone(ctx, t+.12, { f:1320, dur:.32, gain:.06 }); break;
    case 'msg': sTone(ctx, t, { f:620, dur:.09, gain:.09 }); sTone(ctx, t+.07, { f:930, dur:.12, gain:.08 }); break;
    case 'tick': sTone(ctx, t, { f:1250, dur:.12, gain:.22, type:'triangle', attack:.002 }); sTone(ctx, t, { f:2500, dur:.06, gain:.04, type:'square', attack:.001 }); break;
    case 'tick1': sTone(ctx, t, { f:1660, dur:.3, gain:.26, type:'triangle', attack:.002 }); sTone(ctx, t, { f:3320, dur:.1, gain:.05, type:'square', attack:.001 }); break;
    case 'call': [110,165,220,330].forEach((f,i)=>sTone(ctx, t, { f, dur:1.1-i*.15, gain:.09-i*.015, type:i?'sine':'triangle', attack:.004 })); break;
    // --- calls: drums, marimba and gongs, nothing like a tile or card ---
    case 'chow': sTaiko(ctx, t, .45); sMarimba(ctx, t+.05, [523,784]); break;
    case 'pung': sTaiko(ctx, t, .7); sMarimba(ctx, t+.08, [392,494,587], .09); break;
    case 'kong': sTaiko(ctx, t, .7); sTaiko(ctx, t+.16, .85); sGong(ctx, t+.2, 82, .16); break;
    case 'riichi': sTone(ctx, t, { f:1320, dur:1.2, gain:.12 }); sTone(ctx, t, { f:1980, dur:.8, gain:.06 }); sTone(ctx, t, { f:3170, dur:.5, gain:.03 }); break;
    case 'mjwin': [0,.1,.2,.3].forEach((d,i)=>sTaiko(ctx, t+d, .4+i*.12)); sGong(ctx, t+.42, 98, .17); break;
    case 'bite': sTone(ctx, t, { f:900, dur:.08, gain:.12, slide:1.6 }); sTone(ctx, t+.1, { f:1100, dur:.1, gain:.12, slide:1.5 }); break;
    case 'slam': sTaiko(ctx, t, .8); [262,330,392].forEach(f=>sTone(ctx, t+.04, { f, dur:.5, gain:.05, type:'sawtooth', attack:.02 })); break;
    case 'go': sTaiko(ctx, t, .7); sTone(ctx, t+.1, { f:440, dur:.18, gain:.12, type:'triangle' }); sTone(ctx, t+.22, { f:660, dur:.35, gain:.12, type:'triangle' }); break;
    case 'stop': sTaiko(ctx, t, .8); sGong(ctx, t+.05, 110, .15); break;
    case 'alert': sTone(ctx, t, { f:988, dur:.12, gain:.2, type:'triangle' }); sTone(ctx, t+.14, { f:1319, dur:.18, gain:.2, type:'triangle' }); break;
    case 'oops': sTone(ctx, t, { f:330, dur:.4, gain:.06, type:'sawtooth', slide:.5 }); sTone(ctx, t, { f:165, dur:.45, gain:.2, type:'triangle', slide:.6 }); break;
    case 'reveal': sTaiko(ctx, t, .5); sMarimba(ctx, t+.05, [523,659,784,1047], .07, .09); break;
    case 'meld': sMarimba(ctx, t, [523,659,784], .15, .07); break;
  }
}
// which sound goes with a table announcement
function flashSfx(s){
  const f = String(s.flash||'').replace(/!$/,'').toLowerCase(); if (!f) return null;
  switch (s.game){
    case 'mahjong': return { pung:'pung', kong:'kong', chow:'chow', riichi:'riichi', mahjong:'mjwin', 'self-drawn':'mjwin', ron:'mjwin', 'animal bite':'bite', draw:'oops' }[f] || 'call';
    case 'big2': return f==='last card' ? 'alert' : f==='out' ? null : 'slam';
    case 'gostop': return / go$/.test(f) ? 'go' : f==='stop' ? 'stop' : f==='ppuk' ? 'oops' : /points/.test(f) ? 'chip' : 'call';
    case 'rummy': return f==='first meld' ? 'meld' : f==='one tile left' ? 'alert' : null;
    case 'cpoker': return f==='showdown' ? 'reveal' : null;
  }
  return 'call';
}
let fxPrev = { seq:null, rid:null, phase:null, mine:false };
function fxState(s){
  if (!s){ fxPrev = { seq:null, rid:null, phase:null, mine:false }; return; }
  const me = myIdx(); const tiles = s.game==='mahjong' || s.game==='rummy';
  const play = s.game==='gostop' ? 'hwatu' : tiles ? 'tile' : 'card';
  const mine = s.phase!=='over' && s.game!=='cpoker' && s.turn===me;
  if (fxPrev.rid === null){ /* first look at this table: no sound */ }
  else if (s.rid !== fxPrev.rid) sfx(tiles ? 'tileshuffle' : 'shuffle');
  else if (s.seq !== fxPrev.seq){
    if (s.phase==='over' && fxPrev.phase!=='over'){
      const r = s.result || {}; const won = me>=0 && r.winner===me && (!r.gain || r.gain[me] > 0) && !r.draw;
      const fx = flashSfx(s);
      if (fx) sfx(fx); else sfx(play);
      if (fx && fx!=='oops') sayCall(s.flash);
      sfx(won ? 'win' : 'chip', fx==='mjwin' ? 1.1 : fx ? .5 : .25);
    } else {
      const fx = flashSfx(s);
      const call = s.game==='mahjong' && /^(pung|kong|chow|mjwin)$/.test(fx||'');
      if (!call && !(s.game==='gostop' && !reduceMotion())){ sfx(play); if (s.game==='gostop') sfx('hwatu', .22); }
      if (fx) sfx(fx, call ? 0 : .15);
      if (fx && fx!=='chip' && fx!=='oops') sayCall(s.flash);
    }
  }
  if (mine && !fxPrev.mine && s.seq !== fxPrev.seq && fxPrev.rid !== null) sfx('turn', .35);
  fxPrev = { seq:s.seq, rid:s.rid, phase:s.phase, mine };
}

// ----- dock: sound switch + chat -----
const QUICK = ['Nice one! 👏', 'Hurry up 😄', 'Good game 🤝', 'Haha 😂', 'Oops 😅', 'One more round?'];
st.chat = { msgs:[], open:false, unread:0, unsub:null, code:null, first:true };
function dockInit(){
  if ($('#dock')) return;
  const d = document.createElement('div'); d.id = 'dock';
  d.innerHTML = `<div id="tbar" hidden><div class="tfill"></div><span class="tlab"></span></div>
   <div id="chathold" hidden><section id="chatbox" aria-label="Group chat">
     <div class="chhead"><b>💬 Group chat</b><span class="small muted" id="chnote"></span></div>
     <ol id="chlist" aria-live="polite"></ol>
     <div class="chquick">${QUICK.map(q=>`<button class="btn small" data-quick="${esc(q)}">${esc(q)}</button>`).join('')}</div>
     <form id="chform" class="row"><input id="chin" maxlength="200" placeholder="Say something…" autocomplete="off" enterkeyhint="send"><button class="btn pri" type="submit">Send</button></form>
   </section></div>
   <div id="toasts" aria-live="polite"></div>
   <div class="dockbtns">
     <button class="btn dockb" id="chatbtn" hidden aria-label="Room chat">💬<span class="badge" hidden></span></button>
     <button class="btn dockb" id="guidebtn" aria-label="How to play" title="How to play">📖</button>
     <button class="btn dockb" id="sndbtn" aria-label="Sound"></button>
   </div>`;
  document.body.appendChild(d);
  $('#sndbtn').addEventListener('click', ()=>{ SND.on = !SND.on; ls('hp-sound', SND.on?'1':'0'); if (SND.on){ actx(); sfx('chip'); } dockUpdate(); });
  $('#chatbtn').addEventListener('click', ()=>{ const b = $('#chatbox'); if (b && b.isConnected && !$('#chathold').contains(b)){ b.scrollIntoView({ behavior:'smooth', block:'center' }); setTimeout(()=>$('#chin')?.focus({ preventScroll:true }), 400); } st.chat.unread = 0; dockUpdate(); });
  $('#guidebtn').addEventListener('click', ()=>guideOpen(guideGame()));
  $('#chform').addEventListener('submit', e=>{ e.preventDefault(); const i = $('#chin'); const v = i.value.trim(); if (v){ chatSend(v); i.value=''; } });
  d.querySelectorAll('[data-quick]').forEach(b=>b.addEventListener('click', ()=>chatSend(b.dataset.quick)));
}
function dockUpdate(){
  dockInit();
  const sb = $('#sndbtn'); sb.textContent = SND.on ? '🔊' : '🔇'; sb.setAttribute('aria-label', SND.on ? 'Sound on. Tap to mute' : 'Sound off. Tap to turn on'); sb.title = SND.on ? 'Sound on' : 'Sound off';
  const placed = chatShown();
  $('#chatbtn').hidden = !placed;
  const bd = $('#chatbtn .badge'); bd.hidden = !st.chat.unread; bd.textContent = st.chat.unread > 9 ? '9+' : st.chat.unread;
  $('#chnote').textContent = st.online ? '' : 'practice: only the computer hears you';
  const l = $('#chlist'); const sig = st.chat.msgs.length + ':' + (st.chat.msgs.at(-1)?.id || '');
  if (l.dataset.sig !== sig){
    l.dataset.sig = sig;
    l.innerHTML = st.chat.msgs.length ? st.chat.msgs.map(m=>`<li class="${m.pid===st.me.id?'mine':''}"><b>${esc(m.n)}</b> ${esc(m.m)}</li>`).join('') : '<li class="muted small">No messages yet. Say hi!</li>';
  }
  l.scrollTop = l.scrollHeight;
}
// the chat box lives outside the re-rendered page and is moved into the page after each render,
// so typing is never interrupted by game updates
const chatShown = () => { const b = $('#chatbox'); return !!(b && !$('#chathold').contains(b)); };
let chatFocus = null;
function chatPark(){
  const b = $('#chatbox'); if (!b) return;
  const i = $('#chin'); chatFocus = document.activeElement === i ? { s:i.selectionStart, e:i.selectionEnd } : null;
  const l = $('#chlist'); st.chat.scroll = l ? l.scrollTop : 0;
  $('#chathold').appendChild(b);
}
function chatPlace(){
  dockInit();
  const active = st.view==='game' || st.view==='wait';
  if (!active) return;
  if (!$('#chatslot')){
    const lg = $('#log'); if (!lg) return;
    const anchor = lg.closest('details') || lg;
    anchor.insertAdjacentHTML('afterend', '<div id="chatslot"></div>');
  }
  $('#chatslot').appendChild($('#chatbox'));
  if (chatFocus){ const i = $('#chin'); i.focus({ preventScroll:true }); try { i.setSelectionRange(chatFocus.s, chatFocus.e); } catch(e){} }
}
function chatVisible(){ const b = $('#chatbox'); if (!chatShown()) return false; const r = b.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }
function chatStop(){ if (st.chat.unsub) st.chat.unsub(); st.chat = { msgs:[], open:false, unread:0, unsub:null, code:null, first:true }; const l = $('#chlist'); if (l) l.dataset.sig = ''; }
function chatWatch(){
  if (!st.online || !st.db || !st.code){ if (st.chat.code) chatStop(); return; }
  if (st.chat.code === st.code) return;
  chatStop(); st.chat.code = st.code;
  st.chat.unsub = st.db.collection('rooms/'+st.code+'/chat').onSnapshot(q=>{
    const ms = q.docs.map(d=>d.data()).filter(m=>m && typeof m.m==='string' && typeof m.id==='string').sort((a,b)=>(a.t||0)-(b.t||0)).slice(-60);
    const seen = new Set(st.chat.msgs.map(m=>m.id)); const fresh = ms.filter(m=>!seen.has(m.id) && m.pid!==st.me.id);
    st.chat.msgs = ms;
    if (!st.chat.first && fresh.length){
      sfx('msg');
      if (!chatVisible()){ st.chat.unread += fresh.length; fresh.slice(-2).forEach(m=>toast(`${m.n}: ${m.m}`)); }
    }
    st.chat.first = false; dockUpdate();
  }, ()=>{});
}
const BOTSAY = ['Haha 😂', 'Nice one! 👏', 'Hmm… 🤔', 'Lucky! 🍀', 'Not bad 😎', 'Watch this 😏', 'Good game 🤝'];
async function chatSend(text){
  const m = { id: Date.now().toString(36) + rid(4), pid: st.me.id, uid: st.uid || null, n: (st.me.name||'Player').slice(0,16), m: String(text).slice(0,200), t: Date.now() };
  if (!st.online){
    st.chat.msgs = [...st.chat.msgs, m].slice(-60); dockUpdate();
    const s = gs(); const bots = s ? s.players.filter(p=>p.bot) : [];
    if (bots.length && Math.random() < .7) setTimeout(()=>{ const b = bots[Math.floor(Math.random()*bots.length)]; st.chat.msgs = [...st.chat.msgs, { id: rid(8), pid: b.id, n: b.name, m: BOTSAY[Math.floor(Math.random()*BOTSAY.length)], t: Date.now() }].slice(-60); sfx('msg'); dockUpdate(); }, 1200 + Math.random()*1500);
    return;
  }
  if (!st.db || !st.code) return;
  st.chat.msgs = [...st.chat.msgs, m]; dockUpdate();
  try { await st.db.doc('rooms/'+st.code+'/chat/'+m.id).set(m); }
  catch(e){ st.chat.msgs = st.chat.msgs.filter(x=>x.id!==m.id); toast('Message not sent. Check your connection.'); dockUpdate(); }
}
function toast(t){ dockInit(); const box = $('#toasts'); const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; box.appendChild(d); setTimeout(()=>d.remove(), 3500); while (box.children.length > 3) box.firstChild.remove(); }

// ----- turn timer -----
const TIMERS = [0, 10, 15, 30];
st.tseen = { key:null, at:0, fired:false, ticked:-1 };
function deciders(s){
  if (!s || s.phase==='over') return [];
  if (s.game==='cpoker') return s.phase==='arrange' ? s.players.map((p,i)=>i).filter(i=>!s.sets[i] && !s.players[i].bot) : [];
  const p = s.players[s.turn]; return p && !p.bot ? [s.turn] : [];
}
const timerSecs = s => !s || !s.timer ? 0 : s.game==='cpoker' ? s.timer*4 : s.timer;
const BANK = window.HP_BANKTEST || 30; // extra seconds per player per round, used up before the default move
const bankOf = (s, i) => s.game==='cpoker' ? 0 : (s.bank && s.bank[i] != null ? s.bank[i] : BANK);
// called when a player moves: take any time over the limit out of their bank
function bankSpend(prev, next){
  if (!prev || !next || !prev.timer || prev.game==='cpoker' || prev.phase==='over') return;
  const me = myIdx(); if (me < 0 || prev.turn !== me || timerKey(prev) !== st.tseen.key) return;
  const over = (Date.now() - st.tseen.at)/1000 - timerSecs(prev); if (over <= 0) return;
  next.bank = (prev.bank || prev.players.map(()=>BANK)).slice(); next.bank[me] = Math.max(0, Math.round((bankOf(prev, me) - over)*10)/10);
}
const timerKey = s => s.game==='cpoker' ? s.rid : s.rid + ':' + s.seq;
function timerTick(){
  const bar = $('#tbar'); if (!bar) return;
  const s = st.view==='game' ? gs() : null; const T = timerSecs(s); const ds = deciders(s);
  if (!s || !T || !ds.length){ bar.hidden = true; return; }
  const k = timerKey(s); if (st.tseen.key !== k) st.tseen = { key:k, at:Date.now(), fired:false, ticked:-1 };
  const left0 = T - (Date.now() - st.tseen.at)/1000; const me = myIdx(); const mine = ds.includes(me);
  const B = bankOf(s, ds[0]); const inBank = left0 <= 0 && B > 0; const left = inBank ? B + left0 : left0; const full = inBank ? B : T;
  bar.hidden = false; bar.classList.toggle('low', left <= 3); bar.classList.toggle('mine', mine); bar.classList.toggle('bank', inBank);
  bar.querySelector('.tfill').style.width = Math.max(0, Math.min(100, left/full*100)) + '%';
  const who = mine ? (s.game==='cpoker' ? 'Time to set your hands' : 'Your turn') : ds.map(i=>s.players[i].name).join(', ');
  bar.querySelector('.tlab').textContent = inBank ? `${who} · time bank ${Math.max(0, Math.ceil(left))}s` : `${who} · ${Math.max(0, Math.ceil(left))}s${B>0&&mine?` (+${Math.ceil(B)}s bank)`:''}`;
  const endsNow = inBank || B <= 0;
  if (mine && endsNow && left <= 3 && left > 0 && Math.ceil(left) !== st.tseen.ticked){ st.tseen.ticked = Math.ceil(left); sfx(st.tseen.ticked===1 ? 'tick1' : 'tick'); }
  if (endsNow && left <= -1 && !st.tseen.fired && isHost()){ st.tseen.fired = true; timeoutAct(s, ds); }
}
setInterval(timerTick, 250);
// time-outs: Big Two passes, Tile Rummy draws a tile; elsewhere the computer moves and that player gets no winnings this round
function markForfeit(s, i){
  if (!s.ff) s.ff = []; if (!s.ff.includes(i)){ s.ff.push(i); if (!s.ffc) s.ffc = JSON.parse(JSON.stringify(s.chips || [])); }
}
async function timeoutAct(s0, ds){
  const cur = gs(); if (!cur || timerKey(cur) !== timerKey(s0)) return;
  const E = ENG[cur.game]; let s = cur;
  try {
    if (cur.game==='cpoker'){
      const names = [];
      for (const i of ds){
        if (s.sets[i]) continue; const sub = (st.cpSubs||{})[s.players[i].id];
        if (sub && sub.rid===s.rid) continue;
        s = CP.apply(s, i, { t:'foul' }); names.push(s.players[i].name);
      }
      if (!names.length) return;
    } else {
      const i = cur.turn; const h = cur.hands[i] || []; let a, how;
      if (cur.game==='big2'){ if (cur.cur){ a = { t:'pass' }; how = 'they passed'; } else { a = { t:'play', ids:[Math.min(...h)] }; how = 'their lowest card was played (a lead cannot pass)'; } }
      else if (cur.game==='rummy'){ a = { t:'draw' }; how = 'they drew a tile'; }
      else if (cur.game==='mahjong'){
        if (cur.phase==='claim'){ a = { t:'pass' }; how = 'they passed'; }
        else { const id = cur.drew && h.includes(cur.drawn) ? cur.drawn : h.at(-1); a = { t:'discard', id }; how = 'the tile they drew was discarded'; }
      } else if (cur.game==='gostop'){
        if (cur.phase==='gostop'){ a = { t:'stop' }; how = 'they called Stop'; }
        else if (cur.phase==='choose'){ a = { t:'pick', id: cur.pend.opts[0] }; how = 'the first matching card was taken'; }
        else { a = { t:'play', id: h[0] }; how = 'their first card was played'; }
      }
      s = E.apply(cur, i, a);
      s.log.push(cur.players[i].name + ' ran out of time, so ' + how + '.');
      s.bank = (cur.bank || cur.players.map(()=>BANK)).slice(); s.bank[i] = 0;
    }
  } catch(e){ console.warn('timeout', e); return; }
  await commit(s);
}
// at the end of a round, a player who timed out keeps their losses but gives back any winnings
function settleForfeit(s){
  if (!s || s.phase!=='over' || !s.ff || !s.ff.length || s.ffDone || !s.ffc || !s.chips) return s;
  s.ffDone = true; const n = s.chips.length; const adj = Array(n).fill(0);
  const delta = s.chips.map((c,i)=>c - (s.ffc[i]||0));
  for (const f of s.ff){
    if (delta[f] <= 0) continue;
    const amt = delta[f]; adj[f] -= amt;
    const losers = delta.map((d,i)=>({ d, i })).filter(x=>x.d < 0 && !s.ff.includes(x.i));
    const L = losers.reduce((a,x)=>a - x.d, 0); let left = amt;
    losers.forEach((x,k)=>{ const g = k===losers.length-1 ? left : Math.round(amt * (-x.d) / L); adj[x.i] += g; left -= g; });
    if (s.log) s.log.push(s.players[f].name + ' ran out of time earlier, so their winnings this round go back to the other players.');
    s.flash = 'No points for ' + s.players[f].name;
  }
  s.chips = s.chips.map((c,i)=>c + adj[i]);
  if (s.result){ s.result.ff = s.ff.slice(); s.result.adj = adj; }
  return s;
}
function timerPicker(){
  const r = st.room || {}; const host = r.host === st.me.id; const t = r.timer || 0;
  const note = r.game==='cpoker' && t ? ` (Chinese Poker gets ${t*4}s to arrange)` : '';
  if (!host) return `<p class="small muted" style="margin:10px 0 0">Turn timer: ${t ? t+' seconds'+note : 'off'}</p>`;
  return `<div class="row" style="margin-top:12px;align-items:center"><span class="small muted">Turn timer</span>${TIMERS.map(n=>`<button class="btn small" data-timer="${n}" aria-pressed="${t===n}">${n?n+'s':'Off'}</button>`).join('')}</div>
   <p class="small muted" style="margin:6px 0 0">${t ? `If time runs out, ${r.game==='big2'?'the player passes (or the computer leads for them)':r.game==='mahjong'?'the player passes on claims, or the computer discards for them':'the computer plays that move for them'}.${note}` : 'No time limit on turns.'}</p>`;
}

// ----- levels -----
st.level = ls('hp-level') === 'exp' ? 'exp' : 'beg';
const LEVELS = [['beg','Beginner','Hints on: shows playable cards, hand names and warnings'],['exp','Expert','No hints: you spot the plays yourself']];
function levelPicker(where){
  const cur = where==='room' ? ((st.room||{}).level || 'beg') : st.level;
  const host = where!=='room' || (st.room||{}).host === st.me.id;
  if (!host){ const L = LEVELS.find(l=>l[0]===cur); return `<p class="small muted" style="margin:10px 0 0">Level: <b>${L[1]}</b> · ${L[2]}</p>`; }
  return `<div class="row" style="margin-top:12px;align-items:center"><span class="small muted">Level</span>${LEVELS.map(([k,n])=>`<button class="btn small" data-lvl="${k}" aria-pressed="${cur===k}">${n}</button>`).join('')}</div>
   <p class="small muted" style="margin:6px 0 0">${LEVELS.find(l=>l[0]===cur)[2]}.</p>`;
}

function seatsPicker(){
  const r = st.room || {}; const opts = SEATS[r.game]; if (!opts || r.host !== st.me.id) return '';
  const n = (r.players||[]).length;
  return `<div class="row" style="margin:0 0 10px;align-items:center"><span class="small muted">Seats</span>${opts.map(k=>`<button class="btn small" data-rseats="${k}" aria-pressed="${(r.seats||3)===k}" ${k<n?'disabled':''}>${k}</button>`).join('')}</div>`;
}

// Go-Stop jokers: off, or one per player (2 for 2 players, 3 for 3)
st.jokerArt = ls('hp-jokerart') || 'moon';
function jokerPicker(){
  const r = st.room || {}; if (r.game !== 'gostop') return '';
  const host = r.host === st.me.id; const n = (r.seats || 3);
  const btn = (v, t) => `<button class="btn small" data-jk="${v}" aria-pressed="${!!r.jokers === v}" ${host?'':'disabled'}>${t}</button>`;
  return `<div class="row" style="margin:0 0 10px;align-items:center"><span class="small muted">Jokers</span>${btn(false,'Off')}${btn(true,'On')}<span class="small muted">${r.jokers ? `One joker per player. A joker counts as 2 junk; play it to draw a card and go again.` : 'Standard 48-card deck.'}</span></div>`;
}
// ----- friends -----
st.lb.scope = ls('hp-lbscope') || 'all';
if (!Array.isArray(st.profile.fr)) st.profile.fr = [];
const isFriend = uid => st.profile.fr.includes(uid);
function toggleFriend(uid){
  if (!uid || uid === st.uid) return;
  st.profile.fr = isFriend(uid) ? st.profile.fr.filter(x=>x!==uid) : [...st.profile.fr, uid].slice(-80);
  saveProfile(); render();
}
const friendBtn = uid => !uid || !st.uid || uid===st.uid ? '' : isFriend(uid) ? `<span class="small frb ok">✓ Friend</span>`
  : (typeof reqOut==='function' && reqOut(uid)) ? `<span class="small muted frb">Requested</span>`
  : `<button class="btn small frb" data-fr="${esc(uid)}">${(typeof reqIn==='function' && reqIn(uid)) ? 'Accept friend' : '+ Add friend'}</button>`;

function extrasRender(){
  chatPlace(); chatWatch(); dockUpdate();
  if (st.view !== 'game' && st.view !== 'wait') { fxPrev = { seq:null, rid:null, phase:null, mine:false }; }
}
function extrasBind(on){
  on('#guidelobby','click',()=>{ saveName(); guideOpen(st.game); });
  on('[data-rseats]','click',e=>{ const k = +e.currentTarget.dataset.rseats; if (st.room) st.room.seats = k; render(); hostSet({ seats: k }); });
  on('[data-jk]','click',e=>{ const v = e.currentTarget.dataset.jk === 'true'; if (st.room) st.room.jokers = v; render(); hostSet({ jokers: v }); });
  on('[data-timer]','click',e=>{ const n = +e.currentTarget.dataset.timer; if (st.room) st.room.timer = n; render(); hostSet({ timer: n }); });
  on('[data-lvl]','click',e=>{ const v = e.currentTarget.dataset.lvl; st.level = v; ls('hp-level', v); if (st.view==='wait' && st.room && st.room.host===st.me.id){ st.room.level = v; render(); hostSet({ level: v }); } else { saveName(); render(); } });
  on('[data-fr]','click',e=>{ e.stopPropagation(); sendReq(e.currentTarget.dataset.fr); });
  on('[data-lbs]','click',e=>{ st.lb.scope = e.currentTarget.dataset.lbs; ls('hp-lbscope', st.lb.scope); saveName(); render(); });
}
