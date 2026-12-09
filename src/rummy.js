// ===== Tile Rummy engine (numbered-tile rummy: runs, groups, table rearranging, jokers) =====
const RK = (() => {
  const COLORS = ['Red', 'Blue', 'Orange', 'Black'];
  const isJ = id => id >= 104;
  const col = id => Math.floor((id % 52) / 13);
  const numOf = id => (id % 52) % 13 + 1;
  const tname = id => isJ(id) ? 'Joker' : COLORS[col(id)] + ' ' + numOf(id);
  const val = id => isJ(id) ? 30 : numOf(id);
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const clone = s => JSON.parse(JSON.stringify(s));
  function log(s, t) { s.log.push(t); if (s.log.length > 40) s.log.shift(); }

  // returns null or {kind, value, order}
  function analyze(ids) {
    if (ids.length < 3) return null;
    const js = ids.filter(isJ), ns = ids.filter(x => !isJ(x));
    if (!ns.length) return { kind: 'group', value: 0, order: ids.slice() };
    // group
    if (ids.length <= 4 && ns.every(x => numOf(x) === numOf(ns[0])) && new Set(ns.map(col)).size === ns.length) {
      return { kind: 'group', value: numOf(ns[0]) * ids.length, order: [...ns.sort((a, b) => col(a) - col(b)), ...js] };
    }
    // run
    if (ns.every(x => col(x) === col(ns[0]))) {
      const nums = ns.map(numOf).sort((a, b) => a - b);
      if (new Set(nums).size !== nums.length) return null;
      const lo = nums[0], hi = nums[nums.length - 1];
      const gaps = hi - lo + 1 - nums.length;
      if (gaps > js.length) return null;
      let extra = js.length - gaps; let a = lo, b = hi;
      while (extra > 0 && b < 13) { b++; extra--; }
      while (extra > 0 && a > 1) { a--; extra--; }
      if (extra > 0) return null;
      const order = []; let ji = 0; let value = 0;
      const byNum = {}; ns.forEach(x => byNum[numOf(x)] = x);
      for (let k = a; k <= b; k++) { order.push(byNum[k] != null ? byNum[k] : js[ji++]); value += k; }
      return { kind: 'run', value, order };
    }
    return null;
  }

  function newRound(players, chips, round = 1, starter = 0) {
    const pool = shuffle([...Array(106).keys()]);
    const hands = players.map(() => pool.splice(0, 14));
    return { game: 'rummy', n: players.length, players, hands, table: [], pool, opened: players.map(() => false),
      turn: starter % players.length, phase: 'play', passes: 0, round, chips: chips || players.map(() => 0),
      log: ['Round ' + round + ' dealt. ' + players[starter % players.length].name + ' starts. First play must be worth 30+.'], result: null, flash: null, seq: 0 };
  }
  const key = set => set.slice().sort((a, b) => a - b).join(',');
  const handValue = h => h.reduce((a, x) => a + val(x), 0);

  function check(s, p, table, played) {
    if (s.phase !== 'play' || s.turn !== p) return 'Not your turn';
    if (!played.length) return 'Play at least one tile from your rack, or draw';
    if (new Set(played).size !== played.length || !played.every(x => s.hands[p].includes(x))) return 'Those tiles are not in your rack';
    const before = s.table.flat().concat(played).sort((a, b) => a - b).join(',');
    const after = table.flat().sort((a, b) => a - b).join(',');
    if (before !== after) return 'Tiles from the table must stay on the table';
    for (const set of table) if (!analyze(set)) return 'Every set on the table must be a valid run or group';
    if (!s.opened[p]) {
      const old = s.table.map(key); const rest = [];
      const remaining = old.slice();
      for (const set of table) { const k = key(set); const i = remaining.indexOf(k); if (i >= 0) remaining.splice(i, 1); else rest.push(set); }
      if (remaining.length) return 'Before your first meld you cannot change sets on the table';
      if (rest.some(set => set.some(x => !played.includes(x)))) return 'Your first meld must use only your own tiles';
      const v = rest.reduce((a, set) => a + analyze(set).value, 0);
      if (v < 30) return 'Your first meld must be worth at least 30 (now ' + v + ')';
    }
    return null;
  }

  function apply(s0, p, act) {
    const s = clone(s0); s.flash = null; s.seq = (s.seq || 0) + 1;
    if (act.t === 'commit') {
      const err = check(s0, p, act.table, act.played); if (err) throw new Error(err);
      s.table = act.table.map(set => analyze(set).order);
      s.hands[p] = s.hands[p].filter(x => !act.played.includes(x));
      if (!s.opened[p]) { s.opened[p] = true; s.flash = 'First meld!'; }
      s.passes = 0;
      log(s, s.players[p].name + ' plays ' + act.played.length + ' tile' + (act.played.length > 1 ? 's' : '') + '.');
      if (!s.hands[p].length) return endRound(s, p);
      if (s.hands[p].length === 1) s.flash = 'One tile left!';
      s.turn = (p + 1) % s.n; return s;
    }
    if (act.t === 'draw') {
      if (s.phase !== 'play' || s.turn !== p) throw new Error('Not your turn');
      if (s.pool.length) { s.hands[p].push(s.pool.shift()); s.passes = 0; log(s, s.players[p].name + ' draws a tile.'); }
      else {
        s.passes++; log(s, s.players[p].name + ' passes (the pool is empty).');
        if (s.passes >= s.n) {
          const vals = s.hands.map(handValue); const w = vals.indexOf(Math.min(...vals));
          return endRound(s, w, true);
        }
      }
      s.turn = (p + 1) % s.n; return s;
    }
    throw new Error('Illegal action');
  }

  function endRound(s, w, blocked) {
    const pay = s.hands.map((h, i) => i === w ? 0 : handValue(h));
    if (blocked) pay.forEach((v, i) => { if (i !== w) pay[i] = Math.max(0, v - handValue(s.hands[w])); });
    pay.forEach((v, i) => { s.chips[i] -= v; s.chips[w] += v; });
    const lines = s.players.map((_, i) => i).filter(i => i !== w).map(o => ({ o, amt: pay[o], why: [s.hands[o].length + ' tiles left'] }));
    s.phase = 'over'; s.turn = w; s.result = { winner: w, pay, lines, blocked, total: pay.reduce((a, b) => a + b, 0) };
    log(s, s.players[w].name + (blocked ? ' has the lowest rack and wins.' : ' empties their rack and wins!')); s.flash = 'Rummy!';
    return s;
  }

  // ----- bot -----
  function findSets(hand) {
    const out = []; const ns = hand.filter(x => !isJ(x)); const js = hand.filter(isJ);
    // groups
    for (let n = 1; n <= 13; n++) {
      const byC = {}; ns.filter(x => numOf(x) === n).forEach(x => byC[col(x)] ??= x);
      const g = Object.values(byC);
      if (g.length >= 3) out.push(g.slice(0, 4));
      else if (g.length === 2 && js.length) out.push([...g, js[0]]);
    }
    // runs
    for (let c = 0; c < 4; c++) {
      const byN = {}; ns.filter(x => col(x) === c).forEach(x => byN[numOf(x)] ??= x);
      for (let a = 1; a <= 11; a++) {
        let run = [], usedJ = 0;
        for (let k = a; k <= 13; k++) {
          if (byN[k] != null) run.push(byN[k]);
          else if (usedJ < js.length && run.length) { run.push(js[usedJ++]); }
          else break;
          if (run.length >= 3 && byN[a] != null) out.push(run.slice());
        }
      }
    }
    return out.filter(x => analyze(x)).map(x => ({ ids: x, v: analyze(x).value }));
  }
  function bot(s, p) {
    const hand = s.hands[p].slice();
    let table = s.table.map(x => x.slice()); const played = [];
    const left = () => hand.filter(x => !played.includes(x));
    // play sets from rack greedily
    const sets = findSets(hand).sort((a, b) => b.ids.length - a.ids.length || b.v - a.v);
    const chosen = []; const used = new Set();
    for (const st of sets) { if (st.ids.some(x => used.has(x))) continue; chosen.push(st); st.ids.forEach(x => used.add(x)); }
    if (!s.opened[p]) {
      const v = chosen.reduce((a, x) => a + x.v, 0);
      if (v < 30) return { t: 'draw' };
      chosen.forEach(st => { table.push(st.ids); played.push(...st.ids); });
      return { t: 'commit', table, played };
    }
    chosen.forEach(st => { table.push(st.ids); played.push(...st.ids); });
    // lay off single tiles onto table sets
    let progress = true;
    while (progress) {
      progress = false;
      for (const x of left()) {
        for (let i = 0; i < table.length; i++) {
          const cand = [...table[i], x];
          if (analyze(cand)) { table[i] = cand; played.push(x); progress = true; break; }
        }
        if (progress) break;
      }
    }
    // split a long run by inserting a duplicate in the middle
    progress = true;
    while (progress) {
      progress = false;
      for (const x of left()) {
        if (isJ(x)) continue;
        for (let i = 0; i < table.length && !progress; i++) {
          const an = analyze(table[i]); if (an.kind !== 'run' || an.order.length < 5) continue;
          const o = an.order; const k = o.findIndex(y => !isJ(y) && col(y) === col(x) && numOf(y) === numOf(x));
          if (k >= 2 && o.length - k >= 3) {
            const A1 = [...o.slice(0, k), x], B1 = o.slice(k);
            if (analyze(A1) && analyze(B1)) { table.splice(i, 1, A1, B1); played.push(x); progress = true; }
          }
        }
        if (progress) break;
      }
      // borrow a spare tile from the table to finish a pair in the rack
      if (!progress) {
        const L = left();
        outer: for (let i = 0; i < table.length; i++) {
          const an = analyze(table[i]); if (an.order.length < 4) continue;
          const spares = an.kind === 'run' ? [an.order[0], an.order[an.order.length - 1]] : an.order.slice();
          for (const sp of spares) {
            const rest = table[i].filter(y => y !== sp); if (!analyze(rest)) continue;
            for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) {
              const cand = [L[a], L[b], sp];
              if (analyze(cand)) { table[i] = rest; table.push(cand); played.push(L[a], L[b]); progress = true; break outer; }
            }
          }
        }
      }
      // lay off again after changes
      if (progress) for (const x of left()) for (let i = 0; i < table.length; i++) { const cand = [...table[i], x]; if (analyze(cand)) { table[i] = cand; played.push(x); break; } }
    }
    if (!played.length) return { t: 'draw' };
    return { t: 'commit', table, played };
  }

  return { COLORS, isJ, col, numOf, tname, val, analyze, newRound, apply, check, bot, handValue };
})();
if (typeof module !== 'undefined') module.exports = RK;
