// ===== Go-Stop motion: played card -> table match, flipped card -> table match, then captures -> score pile =====
st.animHide = new Set(); st.gsPrev = null; let animToken = 0;
const ANIM = { fly: 550, gap: 180, hold: 500 };
const reduceMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
function rectOf(el){ if (!el) return null; const r = el.getBoundingClientRect(); return r.width ? { x: r.left, y: r.top, w: r.width, h: r.height } : null; }
function cardRects(){ const m = {}; document.querySelectorAll('[data-cid]').forEach(el => { const r = rectOf(el); if (r) m[el.dataset.cid] = r; }); return m; }
function animRehide(){ if (!st.animHide.size) return; document.querySelectorAll('[data-cid]').forEach(el => { if (st.animHide.has(+el.dataset.cid)) el.style.visibility = 'hidden'; }); }
function animShow(ids){ ids.forEach(id => st.animHide.delete(id)); document.querySelectorAll('[data-cid]').forEach(el => { if (ids.includes(+el.dataset.cid)) el.style.visibility = ''; }); }
// a floating copy of a card that glides between two screen rectangles
function flyCard(id, from, to, ms, faceDownStart){
  return new Promise(res => {
    if (!from || !to){ res(); return; }
    const d = document.createElement('div'); d.className = 'card flycard'; d.innerHTML = faceDownStart ? BACK : cardSVG(id);
    Object.assign(d.style, { position:'fixed', left: from.x+'px', top: from.y+'px', width: from.w+'px', height: from.h+'px', zIndex: 60, margin: 0, transition: `transform ${ms}ms cubic-bezier(.3,.7,.3,1)` , pointerEvents:'none' });
    document.body.appendChild(d);
    if (faceDownStart) setTimeout(() => { d.innerHTML = cardSVG(id); }, ms * 0.35);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      d.style.transform = `translate(${to.x - from.x}px, ${to.y - from.y}px) scale(${to.w / from.w}, ${to.h / from.h})`;
    }));
    setTimeout(() => { res(d); }, ms + 20);
  });
}
const wait = ms => new Promise(r => setTimeout(r, ms));
const nudge = (r, k=1) => r && { x: r.x + 14*k, y: r.y + 10*k, w: r.w, h: r.h };

// called just before a Go-Stop state is drawn: work out what moved and where things were
function gsAnimBefore(s){
  const prev = st.gsPrev; st.gsPrev = s && s.game==='gostop' ? JSON.parse(JSON.stringify(s)) : null;
  if (!prev || !s || s.game!=='gostop' || prev.rid !== s.rid || (s.seq||0) !== (prev.seq||0) + 1 || reduceMotion() || st.view !== 'game') return null;
  const p = prev.turn; const n = s.players.length;
  const h = prev.hands[p].find(id => !s.hands[p].includes(id));
  const was = new Set([...prev.table, ...prev.cap.flat(), ...prev.hands.flat()]);
  if (prev.pend && prev.pend.h != null) was.add(prev.pend.h);
  const flipped = [...s.table, ...s.cap.flat()].filter(id => !was.has(id));
  const gained = s.cap[p].filter(id => !prev.cap[p].includes(id));
  const stolen = []; for (let i = 0; i < n; i++) if (i !== p) prev.cap[i].forEach(id => { if (!s.cap[i].includes(id) && s.cap[p].includes(id)) stolen.push({ id, from: i }); });
  if (h == null && !flipped.length && !gained.length) return null;
  const me = myIdx();
  const seatEl = i => i === me ? document.querySelector('.hand') : document.querySelectorAll('.opps .seat')[ [...Array(n).keys()].filter(k => k !== me).indexOf(i) ];
  return { prev, s, p, h, flipped, gained, stolen, old: cardRects(), stock: rectOf(document.querySelector('.stock .card') || document.querySelector('.stock')), seat: rectOf(seatEl(p)) };
}
// called right after the new state is drawn
async function gsAnimAfter(a){
  if (!a) return;
  const tok = ++animToken; const { prev, s, p, h, flipped, gained, stolen, old } = a;
  const moving = [h, ...flipped, ...gained, ...stolen.map(x => x.id)].filter(x => x != null);
  moving.forEach(id => st.animHide.add(id)); animRehide();
  const now = cardRects(); const at = {}; const ghosts = [];
  // cards about to be captured stay where they were on the table until they slide away
  gained.filter(id => prev.table.includes(id) && old[id]).forEach(id => { const d = document.createElement('div'); d.className = 'card flycard'; d.innerHTML = cardSVG(id);
    Object.assign(d.style, { position:'fixed', left: old[id].x+'px', top: old[id].y+'px', width: old[id].w+'px', height: old[id].h+'px', zIndex: 59, margin: 0, pointerEvents:'none' }); document.body.appendChild(d); ghosts.push(d); });
  const month = GS.month;
  // where a card lands on the table: on top of the table card it pairs with, or its own new spot
  const landing = id => {
    const mate = prev.table.find(t => month(t) === month(id) && (gained.includes(t) || s.table.includes(t)));
    const spot = Object.values(at).find(x => x.id !== id && month(x.id) === month(id));
    if (spot) return nudge(spot.r);
    if (mate && old[mate]) return nudge(old[mate]);
    if (now[id]) return now[id];
    const hole = document.querySelector('.felt .slotcard'); return hole ? rectOf(hole) : null;
  };
  const ghostOf = {};
  gained.filter(id => prev.table.includes(id) && old[id]).forEach((id, k) => { ghostOf[id] = ghosts[k]; });
  const done = new Set();
  // slide a set of captured cards from where they sit now to the player's score pile
  const sweep = async ids => {
    ids = ids.filter(id => !done.has(id)); if (!ids.length) return;
    await wait(ANIM.hold); if (tok !== animToken) return;
    const flights = ids.map(id => {
      done.add(id);
      const st0 = stolen.find(x => x.id === id);
      const src = st0 ? old[id] : (at[id] ? at[id].r : old[id]);
      const gh = ghostOf[id]; if (gh){ gh.remove(); delete ghostOf[id]; }
      return flyCard(id, src, now[id], ANIM.fly + 80, false).then(g => { g && g.remove(); animShow([id]); });
    });
    sfx('card'); await Promise.all(flights);
  };
  try {
    if (h != null){
      const from = old[h] || (a.seat && { x: a.seat.x + a.seat.w/2 - 30, y: a.seat.y, w: (now[h]||old[prev.table[0]]||{w:60}).w, h: (now[h]||old[prev.table[0]]||{h:96}).h });
      const to = landing(h); sfx('hwatu');
      const g = await flyCard(h, from, to, ANIM.fly, false); if (tok !== animToken){ g && g.remove(); return; }
      if (g){ ghostOf[h] = g; at[h] = { id: h, r: to }; }
      if (s.table.includes(h)){ g && g.remove(); delete ghostOf[h]; animShow([h]); }
      // the played pair goes to the score pile before the pile card is turned over,
      // unless the turned card is the same month (ppuk / four of a kind settle after the flip)
      if (gained.includes(h) && !flipped.some(f => month(f) === month(h)))
        await sweep(gained.filter(id => id === h || (prev.table.includes(id) && month(id) === month(h))));
    }
    for (const f of flipped){
      await wait(ANIM.gap); if (tok !== animToken) break;
      const from = a.stock || now[f]; const sz = now[f] || (h!=null && at[h] && at[h].r) || from;
      const to = landing(f); sfx('hwatu');
      const g = await flyCard(f, from && sz ? { x: from.x, y: from.y, w: sz.w, h: sz.h } : from, to, ANIM.fly, true);
      if (g){ ghostOf[f] = g; at[f] = { id: f, r: to }; }
      if (s.table.includes(f)){ g && g.remove(); delete ghostOf[f]; animShow([f]); }
    }
    if (tok !== animToken) return;
    // whatever else was captured (flipped pairs, stolen junk) slides over together
    await sweep(gained);
  } finally {
    ghosts.forEach(g => g.remove()); Object.values(ghostOf).forEach(g => g && g.remove());
    if (tok === animToken){ const all = [...st.animHide]; animShow(all); }
  }
}
