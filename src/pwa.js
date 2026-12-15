// ----- phone app feel: install to home screen, offline play, turn / friend alerts -----
// Runs inside the app script (uses st, gs, myIdx, deciders, GAMES, toast, render, ls, $, esc).
const PWA = {
  sw: null, prompt: null, online: navigator.onLine !== false,
  standalone: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
  ios: /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
  alerts: ls('hp-alerts') === '1', seenTurn: '', seenFr: new Set(), seenJoin: '', hidden: false,
};
if ('serviceWorker' in navigator && window.HP_STANDALONE && (location.protocol === 'https:' || location.hostname === 'localhost')){
  navigator.serviceWorker.register('sw.js').then(r => { PWA.sw = r; }).catch(e => console.warn('service worker', e));
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); PWA.prompt = e; pwaRender(); });
window.addEventListener('appinstalled', () => { PWA.prompt = null; PWA.standalone = true; toast('Hanpan is on your home screen 🎉'); pwaRender(); });
function pwaNet(on){
  if (PWA.online === on) return; PWA.online = on;
  toast(on ? 'Back online' : 'You are offline. Create a room to play the computer.');
  if (st.view === 'lobby') render(); else pwaRender();
}
window.addEventListener('online', () => pwaNet(true));
window.addEventListener('offline', () => pwaNet(false));

const pwaCanNotify = () => 'Notification' in window;
async function pwaAlertsToggle(){
  if (PWA.alerts){ PWA.alerts = false; ls('hp-alerts', '0'); return pwaRender(); }
  if (!pwaCanNotify()){ toast(PWA.ios && !PWA.standalone ? 'On iPhone, add Hanpan to your home screen first, then turn on alerts.' : 'This browser cannot show alerts.'); return; }
  let p = Notification.permission;
  if (p === 'default'){ try { p = await Notification.requestPermission(); } catch(e){} }
  if (p !== 'granted'){ toast('Alerts are blocked. Allow notifications for this site in your browser settings.'); return pwaRender(); }
  PWA.alerts = true; ls('hp-alerts', '1'); pwaNotify('Alerts are on', 'We will tell you when it is your turn or a friend wants to play.', 'hp-test', true); pwaRender();
}
async function pwaNotify(title, body, tag, force){
  if (!force && (!PWA.alerts || !document.hidden)) return;
  try { navigator.setAppBadge && navigator.setAppBadge(1); } catch(e){}
  if (!pwaCanNotify() || Notification.permission !== 'granted') return;
  const opt = { body, tag, renotify: true, icon: 'icon-192.png', badge: 'icon-192.png', vibrate: [120, 60, 120], data: { url: location.href } };
  try { const r = PWA.sw || await navigator.serviceWorker?.getRegistration(); if (r){ await r.showNotification(title, opt); return; } } catch(e){}
  try { new Notification(title, opt); } catch(e){}
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden){ try { navigator.clearAppBadge && navigator.clearAppBadge(); } catch(e){}
    PWA.sw?.getNotifications?.().then(ns => ns.forEach(n => n.close())).catch(()=>{}); }
});
const pwaGameName = g => (GAMES.find(x => x.id === g) || {}).name || 'Hanpan';
// watch for: my turn, incoming friend requests, players joining my room
function pwaWatch(){
  const s = st.view === 'game' ? gs() : null;
  if (s && st.online){
    const me = myIdx(); const mine = me >= 0 && deciders(s).includes(me);
    const key = mine ? (st.code + ':' + (s.rid || '') + ':' + (s.seq ?? '') + ':' + s.turn + ':' + s.phase) : '';
    if (mine && key !== PWA.seenTurn){
      PWA.seenTurn = key;
      if (document.hidden) pwaNotify(s.game === 'cpoker' ? 'Set your hands' : 'Your turn', pwaGameName(s.game) + ' · room ' + st.code, 'hp-turn');
      else if (s.players.filter(p => !p.bot).length > 1) try { navigator.vibrate && navigator.vibrate(60); } catch(e){}
    }
    if (!mine) PWA.seenTurn = '';
  }
  if (st.view === 'wait' && st.room && st.room.host === st.me.id){
    const humans = st.room.players.filter(p => !p.bot && p.id !== st.me.id);
    const k = st.code + ':' + humans.length;
    if (PWA.seenJoin.startsWith(st.code + ':') && humans.length > +PWA.seenJoin.split(':')[1])
      pwaNotify(humans.at(-1).name + ' joined your room', pwaGameName(st.room.game) + ' · room ' + st.code + '. Tap to start.', 'hp-join');
    PWA.seenJoin = k;
  } else PWA.seenJoin = '';
  const inc = (st.fq && st.fq.inc) || [];
  inc.forEach(r => { if (!PWA.seenFr.has(r.id)){ PWA.seenFr.add(r.id); if (PWA.frReady) pwaNotify('Friend request', (r.fn || 'Someone') + ' wants to be friends on Hanpan.', 'hp-fr-' + r.id); } });
  if (st.db && st.fqSub && !PWA.frReady) setTimeout(() => { PWA.frReady = true; }, 4000); // skip requests already waiting at start
}
setInterval(pwaWatch, 1000);

// lobby card: install button + alerts switch + offline note
function pwaHTML(){
  const inst = PWA.standalone ? '' : PWA.prompt ? `<button class="btn gold" id="pwainst">📲 Install app</button>`
    : PWA.ios ? `<span class="small muted">📲 To install: tap <b>Share</b> <span aria-hidden="true">⎋</span> then <b>Add to Home Screen</b>.</span>` : '';
  const al = `<button class="btn" id="pwaalert" aria-pressed="${PWA.alerts}">${PWA.alerts ? '🔔 Alerts on' : '🔕 Turn alerts'}</button>`;
  const off = PWA.online ? '' : `<p class="small" style="margin:6px 0 0;color:var(--gold)">You are offline. Create a room to play against the computer; online rooms come back when you reconnect.</p>`;
  return `<div id="pwacard" class="row" style="margin-top:12px">${inst}${al}<span class="small muted" style="flex:1 1 180px">${PWA.alerts ? 'We alert you when it is your turn or a friend wants to play, while Hanpan is open or in the background.' : 'Get a buzz when it is your turn.'}</span></div>${off}`;
}
function pwaRender(){
  const old = $('#pwacard'); if (old){ if (old.nextElementSibling?.dataset?.pwa) old.nextElementSibling.remove(); old.remove(); }
  if (st.view !== 'lobby') return;
  const at = document.querySelector('.lobbyacts'); if (!at) return;
  const t = document.createElement('template'); t.innerHTML = pwaHTML();
  const nodes = [...t.content.children]; nodes.slice(1).forEach(n => n.dataset.pwa = '1');
  at.before(...nodes);
  $('#pwainst')?.addEventListener('click', async () => { const p = PWA.prompt; if (!p) return; PWA.prompt = null; p.prompt(); try { await p.userChoice; } catch(e){} pwaRender(); });
  $('#pwaalert')?.addEventListener('click', pwaAlertsToggle);
}
