// ===== Social (v1.2): sign-in, @usernames, friend requests, quick match with strangers =====

// ----- account (standalone site only) -----
st.acct = { guest: true, name: '', email: '', busy: false, msg: '' };
async function acctLoad(){
  if (!window.HP_AUTH) return;
  try { const i = await window.HP_AUTH.info(); Object.assign(st.acct, i); } catch(e){}
  try {
    const r = window.HP_AUTH.lezekiResult ? await window.HP_AUTH.lezekiResult() : null;
    if (r && r.ok && r.switched) { ls('hp-profile', ''); location.reload(); return; } // this Lezeki member already had another account
    if (r && r.error) st.acct.msg = LZERR[r.error] || 'Could not sign in with Lezeki. Try again.';
  } catch(e){}
  if (st.view === 'lobby') render();
}
const LZERR = { cancelled: 'Lezeki sign-in was cancelled.', expired: 'Lezeki sign-in took too long. Try again.', code_expired: 'Lezeki sign-in took too long. Try again.',
  'Failed to fetch': 'Could not reach the sign-in service. Check your connection and try again.', worker_not_configured: 'Lezeki sign-in is not switched on yet.' };
async function acctLezeki(){
  st.acct.busy = true; st.acct.msg = ''; render();
  try { await window.HP_AUTH.lezeki(); }
  catch(e){ st.acct.busy = false; st.acct.msg = e && e.code === 'lezeki/not-configured' ? 'Lezeki sign-in is not switched on yet.' : 'Could not start Lezeki sign-in. Try again.'; render(); }
}
async function acctGoogle(){
  st.acct.busy = true; st.acct.msg = ''; render();
  try {
    const r = await window.HP_AUTH.google();
    if (r.switched) ls('hp-profile', ''); // a different account: its own profile comes from the server
    location.reload();
  } catch(e){
    st.acct.busy = false;
    const c = e && e.code || '';
    st.acct.msg = c.includes('popup-closed') || c.includes('cancelled') ? 'Sign-in was cancelled.' : c.includes('popup-blocked') ? 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.' : c.includes('unauthorized-domain') || c.includes('operation-not-allowed') ? 'Google sign-in is not switched on for this site yet.' : 'Could not sign in. Try again.';
    render();
  }
}
async function acctSignOut(){
  try { await window.HP_AUTH.signOut(); } catch(e){}
  ls('hp-profile', ''); ls('hp-uid', ''); try { sessionStorage.clear(); } catch(e){}
  location.reload();
}
function acctHTML(){
  if (!window.HP_AUTH) return '';
  const a = st.acct;
  const lzOn = window.HP_AUTH.lezekiReady && window.HP_AUTH.lezekiReady();
  const lzBtn = lzOn && !a.lezeki ? `<button class="btn small lzbtn" id="lzsign" ${a.busy?'disabled':''}>${LZICON} ${a.guest ? 'Sign in with Lezeki' : 'Connect Lezeki'}</button>` : '';
  return `<div class="acct row">${a.guest
    ? `<span class="small muted">Playing as a guest. Sign in to keep your friends and stats on every device.</span>${lzBtn}<button class="btn small" id="gsign" ${a.busy?'disabled':''}>${GICON} Sign in with Google</button>`
    : `<span class="small muted">Signed in as <b>${esc(a.name || a.email || 'Lezeki member')}</b>${a.lezeki ? ' <span class="lztag">Lezeki</span>' : ''}</span>${lzBtn}<button class="btn small" id="gout">Sign out</button>`}
    ${a.msg?`<span class="small err">${esc(a.msg)}</span>`:''}</div>`;
}
const LZICON = '<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" style="vertical-align:-2px;margin-right:4px"><circle cx="12" cy="12" r="11" fill="#f2c14e"/><path d="M8.5 6.5v11h7" fill="none" stroke="#1d2f4a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const GICON = '<svg width="14" height="14" viewBox="0 0 48 48" aria-hidden="true" style="vertical-align:-2px;margin-right:4px"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

// when this device switches to another account, take that account's profile from the server
async function acctSync(){
  if (!st.db || !st.uid) return;
  if (ls('hp-uid') === st.uid) return;
  try {
    const s = await st.db.doc('profiles/'+st.uid).get();
    if (s.exists){ const x = s.data();
      st.profile = { name: String(x.name||'').slice(0,16), av: cleanAv(x.av), fr: Array.isArray(x.fr) ? x.fr.filter(u=>typeof u==='string').slice(-80) : [], h: typeof x.h==='string' ? x.h : '' };
      if (st.profile.name){ st.me.name = st.profile.name; ls('hp-name', st.profile.name); }
      ls('hp-profile', JSON.stringify(st.profile)); st.profSig = null;
    } else if (ls('hp-uid')) { st.profile.fr = []; st.profile.h = ''; }
    ls('hp-uid', st.uid);
  } catch(e){}
}

// ----- @username -----
const HANDLE_RE = /^[a-z0-9_]{3,15}$/;
function handleHTML(){
  if (!st.db || !st.uid) return '';
  const h = st.profile.h || '';
  return `<div class="row hrow"><label class="small muted" for="hin">Username</label><span class="hat">@</span><input id="hin" maxlength="15" value="${esc(st.hEdit ?? h)}" placeholder="pick one so friends can find you" autocomplete="off" spellcheck="false">
    <button class="btn small" id="hsave" ${st.hBusy?'disabled':''}>${h?'Change':'Save'}</button><span class="small ${st.hErr?'err':'muted'}">${esc(st.hMsg||'')}</span></div>`;
}
async function claimHandle(){
  const v = String($('#hin')?.value||'').trim().toLowerCase().replace(/^@/,'');
  st.hEdit = v; st.hErr = false;
  if (v === st.profile.h){ st.hMsg = 'That is already your username.'; return render(); }
  if (!HANDLE_RE.test(v)){ st.hErr = true; st.hMsg = 'Use 3 to 15 letters, numbers or _.'; return render(); }
  st.hBusy = true; st.hMsg = 'Checking…'; render();
  try {
    const ref = st.db.doc('handles/'+v); const s = await ref.get();
    if (s.exists && s.data().uid !== st.uid){ st.hErr = true; st.hMsg = '@'+v+' is taken. Try another.'; }
    else {
      if (!s.exists) await ref.set({ uid: st.uid });
      const old = st.profile.h; st.profile.h = v; st.profSig = null; saveProfile();
      if (old && old !== v) st.db.doc('handles/'+old).delete().catch(()=>{});
      st.hEdit = null; st.hMsg = 'Saved. Friends can find you as @'+v+'.';
    }
  } catch(e){ st.hErr = true; st.hMsg = 'That username is taken or could not be saved.'; }
  st.hBusy = false; render();
}

// ----- friend requests -----
// freq/<to>__<from> = { from, to, fn, st:'p' (pending) | 'ok' (accepted) }
st.fq = { inc: [], out: [], msg: '', err: false };
function qMine(col, field, val, cb){
  const c = st.db.collection(col);
  if (typeof c.where === 'function') return c.where(field, '==', val).onSnapshot(cb, ()=>{});
  return c.onSnapshot(snap => cb({ docs: snap.docs.filter(d => (d.data()||{})[field] === val) }), ()=>{});
}
function frWatch(){
  if (!st.db || !st.uid || st.fqSub) return; st.fqSub = true;
  qMine('freq', 'to', st.uid, snap => {
    st.fq.inc = snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(r => r.st === 'p' && !isFriend(r.from));
    // they accepted a request I sent earlier the other way round
    snap.docs.forEach(d => { const r = d.data(); if (r.st === 'p' && isFriend(r.from)) st.db.doc('freq/'+d.id).set({ ...r, st:'ok' }).catch(()=>{}); });
    if (st.view === 'lobby' || st.view === 'wait') render(); else dockUpdate();
  });
  qMine('freq', 'from', st.uid, snap => {
    const out = []; let changed = false;
    snap.docs.forEach(d => { const r = d.data();
      if (r.st === 'ok'){ if (!isFriend(r.to)){ st.profile.fr = [...st.profile.fr, r.to].slice(-80); changed = true; } st.db.doc('freq/'+d.id).delete().catch(()=>{}); }
      else out.push({ id: d.id, ...r }); });
    st.fq.out = out;
    if (changed){ saveProfile(); st.fq.msg = ''; }
    if (st.view === 'lobby' || st.view === 'wait') render();
  });
}
const reqOut = uid => st.fq.out.some(r => r.to === uid);
const reqIn = uid => st.fq.inc.find(r => r.from === uid);
async function sendReq(uid){
  if (!uid || uid === st.uid || isFriend(uid)) return;
  const inc = reqIn(uid); if (inc) return acceptReq(inc.id);
  st.fq.out = [...st.fq.out, { id: uid+'__'+st.uid, from: st.uid, to: uid, st:'p' }]; render();
  try { await st.db.doc('freq/'+uid+'__'+st.uid).set({ from: st.uid, to: uid, fn: (st.me.name||'Player').slice(0,16), st: 'p' }); }
  catch(e){ st.fq.out = st.fq.out.filter(r => r.to !== uid); st.fq.err = true; st.fq.msg = 'Could not send the request.'; render(); }
}
async function acceptReq(id){
  const r = st.fq.inc.find(x => x.id === id); if (!r) return;
  st.profile.fr = [...st.profile.fr.filter(u => u !== r.from), r.from].slice(-80); saveProfile();
  st.fq.inc = st.fq.inc.filter(x => x.id !== id); render();
  try { await st.db.doc('freq/'+id).set({ from: r.from, to: r.to, fn: r.fn || '', st: 'ok' }); } catch(e){}
}
async function declineReq(id){ st.fq.inc = st.fq.inc.filter(x => x.id !== id); render(); try { await st.db.doc('freq/'+id).delete(); } catch(e){} }
async function cancelReq(uid){ st.fq.out = st.fq.out.filter(r => r.to !== uid); render(); try { await st.db.doc('freq/'+uid+'__'+st.uid).delete(); } catch(e){} }
function unfriend(uid){ st.profile.fr = st.profile.fr.filter(x => x !== uid); saveProfile(); render(); }
async function findFriend(){
  const v = String($('#fsearch')?.value||'').trim().toLowerCase().replace(/^@/,''); st.fq.err = false;
  if (!HANDLE_RE.test(v)){ st.fq.err = true; st.fq.msg = 'Type their username, like @derrick.'; return render(); }
  st.fq.msg = 'Looking…'; render();
  try {
    const s = await st.db.doc('handles/'+v).get();
    if (!s.exists){ st.fq.err = true; st.fq.msg = 'Nobody has the username @'+v+' yet.'; return render(); }
    const uid = s.data().uid;
    if (uid === st.uid){ st.fq.msg = 'That is you!'; return render(); }
    if (isFriend(uid)){ st.fq.msg = '@'+v+' is already your friend.'; return render(); }
    await sendReq(uid); st.fq.msg = reqIn(uid) ? 'You are now friends with @'+v+'.' : 'Friend request sent to @'+v+'.';
    const i = $('#fsearch'); if (i) i.value = '';
  } catch(e){ st.fq.err = true; st.fq.msg = 'Could not look that up. Try again.'; }
  render();
}
const pName = uid => (st.lb.profiles[uid] && st.lb.profiles[uid].name) || 'Player';
const pHandle = uid => (st.lb.profiles[uid] && st.lb.profiles[uid].h) ? '@'+st.lb.profiles[uid].h : '';
function friendsHTML(){
  if (!st.db || !st.uid) return '';
  const fr = st.profile.fr || [];
  return `<section class="panel friends" style="margin-top:24px" aria-label="Friends">
    <div class="top" style="margin-bottom:6px"><h2>Friends${fr.length?' ('+fr.length+')':''}</h2>
      <div class="row"><input id="fsearch" maxlength="16" placeholder="@username" autocomplete="off" spellcheck="false" style="max-width:180px"><button class="btn small" id="fadd">Add friend</button></div></div>
    ${st.fq.msg?`<p class="small ${st.fq.err?'err':'muted'}" style="margin:0 0 8px">${esc(st.fq.msg)}</p>`:''}
    ${st.fq.inc.length?`<h3 class="small" style="margin:6px 0">Friend requests</h3><ul class="plist">${st.fq.inc.map(r=>`<li><span class="nmav">${avatarHTML(st.lb.profiles[r.from]?.av,26)}<b>${esc(st.lb.profiles[r.from]?.name || r.fn || 'Player')}</b> <span class="small muted">${esc(pHandle(r.from))}</span></span><span class="row"><button class="btn small pri" data-facc="${esc(r.id)}">Accept</button><button class="btn small" data-fdec="${esc(r.id)}">Decline</button></span></li>`).join('')}</ul>`:''}
    ${fr.length?`<ul class="plist">${fr.map(u=>`<li><span class="nmav">${avatarHTML(st.lb.profiles[u]?.av,26)}${esc(pName(u))} <span class="small muted">${esc(pHandle(u))}</span></span><button class="btn small" data-funf="${esc(u)}">Remove</button></li>`).join('')}</ul>`
      : `<p class="small muted" style="margin:0">No friends yet. Add someone by their username, or tap + Add friend next to a player in a room or on the leaderboard.</p>`}
    ${st.fq.out.length?`<p class="small muted" style="margin:8px 0 0">Waiting for: ${st.fq.out.map(r=>`${esc(pName(r.to))} <button class="linkbtn" data-fcan="${esc(r.to)}">cancel</button>`).join(', ')}</p>`:''}
  </section>`;
}

// ----- quick match with strangers -----
// open/<code> = { game, v, seats, n, t, lvl } is written by the host of a public room while it waits for players
const OPEN_TTL = 45000;
async function quickMatch(){
  saveName(); if (!st.me.name){ st.err = 'Type your name first.'; return render(); }
  if (!st.db){ st.err = 'Finding players needs the online version.'; return render(); }
  st.err = ''; st.qm = 'Looking for a table…'; render();
  try {
    const snap = await st.db.collection('open').get(); const now = Date.now();
    const rooms = snap.docs.map(d => ({ code: d.id, ...d.data() }))
      .filter(r => r.game === st.game && (st.game !== 'mahjong' || r.v === st.mjv) && now - (r.t||0) < OPEN_TTL && (r.n||0) < (r.seats||4))
      .sort((a,b) => (b.n||0) - (a.n||0) || (a.t||0) - (b.t||0));
    for (const r of rooms){ const ok = await joinCode(r.code, true); if (ok){ st.qm = ''; return; } }
    st.qm = ''; await createRoom({ pub: true });
  } catch(e){ st.qm = ''; st.err = 'Could not look for players. Try again.'; render(); }
}
let openTimer = null;
function openTick(){
  if (!st.db) return;
  const r = st.room; const me = st.me.id;
  const want = st.online && st.view === 'wait' && r && r.pub && r.status === 'wait' && r.host === me && (r.players||[]).length < (r.seats||4) ? st.code : null;
  if (st.openCode && st.openCode !== want){ st.db.doc('open/'+st.openCode).delete().catch(()=>{}); st.openCode = null; st.openSig = null; }
  const n = r ? (r.players||[]).length : 0, seats = r ? r.seats || 4 : 4;
  // a full public table starts on its own
  if (st.online && st.view === 'wait' && r && r.pub && r.status === 'wait' && r.host === me && n >= seats && st.autoStarted !== st.code){ st.autoStarted = st.code; setTimeout(()=>{ const b = $('#start'); if (b && !b.disabled) b.click(); }, 600); }
  if (!want) return;
  const sig = [n, seats, r.level].join();
  if (sig !== st.openSig || Date.now() - (st.openAt||0) > 15000){
    st.openCode = want; st.openSig = sig; st.openAt = Date.now();
    st.db.doc('open/'+want).set({ game: r.game, v: r.variant || '', seats, n, lvl: r.level || 'beg', t: Date.now() }).catch(()=>{ st.openSig = null; });
  }
}
function socialWaitNote(){
  const r = st.room || {}; if (!r.pub) return '';
  const n = (r.players||[]).length, seats = r.seats || 4;
  return `<p class="small pubnote">🌐 Public table: players looking for a ${esc(gname(r.game))} game can join. ${n < seats ? (r.host===st.me.id ? 'It starts on its own when every seat is taken, or press Start to fill the rest with computer players.' : 'Waiting for more players…') : 'Table is full.'}</p>`;
}

// ----- hooks -----
function socialRender(){ frWatch(); clearTimeout(openTimer); openTick(); openTimer = setTimeout(()=>{ openTick(); }, 15500); }
function socialBind(on){
  on('#gsign','click',acctGoogle); on('#lzsign','click',acctLezeki); on('#gout','click',acctSignOut);
  on('#hsave','click',claimHandle); on('#hin','keydown',e=>{ if (e.key==='Enter') claimHandle(); });
  on('#fadd','click',findFriend); on('#fsearch','keydown',e=>{ if (e.key==='Enter') findFriend(); });
  on('[data-facc]','click',e=>acceptReq(e.currentTarget.dataset.facc));
  on('[data-fdec]','click',e=>declineReq(e.currentTarget.dataset.fdec));
  on('[data-fcan]','click',e=>cancelReq(e.currentTarget.dataset.fcan));
  on('[data-funf]','click',e=>unfriend(e.currentTarget.dataset.funf));
  on('#quick','click',quickMatch);
}
async function socialInit(){ await acctSync(); acctLoad(); frWatch(); setInterval(()=>{ if (st.view==='wait') openTick(); }, 15000); }
