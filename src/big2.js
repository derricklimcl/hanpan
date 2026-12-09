// ===== Big Two engine =====
const B2 = (() => {
  const RANKS = ['3','4','5','6','7','8','9','10','J','Q','K','A','2'];
  const SUITS = ['♦','♣','♥','♠'];
  const SUITN = ['diamonds','clubs','hearts','spades'];
  const rank = id => Math.floor(id / 4), suit = id => id % 4;
  const cname = id => RANKS[rank(id)] + SUITS[suit(id)];
  const TYPES = { 1:'single', 2:'pair', 3:'triple', 51:'straight', 52:'flush', 53:'full house', 54:'four of a kind', 55:'straight flush' };
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // returns {t, key, name} or null
  function classify(ids) {
    const c = ids.slice().sort((a, b) => a - b), n = c.length;
    if (new Set(c).size !== n) return null;
    const rs = c.map(rank);
    if (n === 1) return { t: 1, key: c[0] };
    if (n === 2) return rs[0] === rs[1] ? { t: 2, key: c[1] } : null;
    if (n === 3) return rs[0] === rs[2] ? { t: 3, key: rs[0] } : null;
    if (n !== 5) return null;
    const flush = c.every(x => suit(x) === suit(c[0]));
    const straight = rs.every((r, i) => i === 0 || r === rs[i - 1] + 1);
    if (straight && flush) return { t: 55, key: c[4] };
    const cnt = {}; rs.forEach(r => cnt[r] = (cnt[r] || 0) + 1);
    const v = Object.entries(cnt).sort((a, b) => b[1] - a[1]);
    if (v[0][1] === 4) return { t: 54, key: +v[0][0] };
    if (v[0][1] === 3 && v[1][1] === 2) return { t: 53, key: +v[0][0] };
    if (flush) return { t: 52, key: c[4] };
    if (straight) return { t: 51, key: c[4] };
    return null;
  }
  const comboName = cb => TYPES[cb.t];
  function beats(a, b) { // a beats b?
    if (!b) return true;
    const sa = a.t > 50 ? 5 : a.t, sb = b.t > 50 ? 5 : b.t;
    if (sa !== sb) return false;
    if (sa === 5 && a.t !== b.t) return a.t > b.t;
    return a.key > b.key;
  }

  function newRound(players, chips, round = 1) {
    const n = 4; const deck = shuffle([...Array(52).keys()]);
    const hands = players.map((_, i) => deck.slice(i * 13, i * 13 + 13).sort((a, b) => a - b));
    const start = hands.findIndex(h => h.includes(0));
    return { game: 'big2', n, players, hands, turn: start, cur: null, passed: players.map(() => false), first: true,
      log: ['Round ' + round + ' dealt. ' + players[start].name + ' has the 3♦ and leads.'], round,
      chips: chips || players.map(() => 0), phase: 'play', result: null, flash: null, seq: 0, played: 0 };
  }
  const clone = s => JSON.parse(JSON.stringify(s));
  function log(s, t) { s.log.push(t); if (s.log.length > 40) s.log.shift(); }

  function check(s, p, ids) { // error string or null
    if (s.phase !== 'play' || s.turn !== p) return 'Not your turn';
    if (!ids.length) return 'Pick some cards';
    if (!ids.every(id => s.hands[p].includes(id))) return 'Card not in hand';
    const cb = classify(ids); if (!cb) return 'Not a valid combination';
    if (s.first && !ids.includes(0)) return 'The first play must include the 3♦';
    if (s.cur && (s.cur.ids.length !== ids.length)) return 'Must play ' + s.cur.ids.length + ' card' + (s.cur.ids.length > 1 ? 's' : '');
    if (s.cur && !beats(cb, s.cur.cb)) return 'Too low to beat the ' + comboName(s.cur.cb);
    return null;
  }

  function apply(s0, p, act) {
    const s = clone(s0); s.flash = null; s.seq = (s.seq || 0) + 1;
    if (act.t === 'play') {
      const err = check(s0, p, act.ids); if (err) throw new Error(err);
      const ids = act.ids.slice().sort((a, b) => a - b), cb = classify(ids);
      s.hands[p] = s.hands[p].filter(x => !ids.includes(x));
      s.cur = { ids, cb, by: p }; s.first = false; s.passed = s.passed.map(() => false); s.played++;
      log(s, s.players[p].name + ' plays ' + comboName(cb) + ' ' + ids.map(cname).join(' ') + '.');
      if (cb.t > 52) s.flash = comboName(cb) + '!';
      if (!s.hands[p].length) return endRound(s, p);
      if (s.hands[p].length === 1) { log(s, s.players[p].name + ' has one card left!'); s.flash = s.flash || 'Last card!'; }
      s.turn = (p + 1) % s.n; return s;
    }
    if (act.t === 'pass') {
      if (s.phase !== 'play' || s.turn !== p) throw new Error('Not your turn');
      if (!s.cur) throw new Error('You lead, so you cannot pass');
      s.passed[p] = true; log(s, s.players[p].name + ' passes.');
      s.turn = (p + 1) % s.n;
      if (s.turn === s.cur.by) { log(s, s.players[s.turn].name + ' wins the trick and leads.'); s.cur = null; s.passed = s.passed.map(() => false); }
      return s;
    }
    throw new Error('Illegal action');
  }

  const penalty = k => k * (k >= 13 ? 3 : k >= 10 ? 2 : 1);
  function endRound(s, w) {
    const pay = s.players.map((_, i) => i === w ? 0 : penalty(s.hands[i].length));
    const lines = s.players.map((_, i) => i).filter(i => i !== w).map(o => ({ o, amt: pay[o], why: [s.hands[o].length + ' cards left' + (s.hands[o].length >= 13 ? ', ×3' : s.hands[o].length >= 10 ? ', ×2' : '')] }));
    pay.forEach((v, i) => { s.chips[i] -= v; s.chips[w] += v; });
    s.phase = 'over'; s.turn = w;
    s.result = { winner: w, pay, lines, total: pay.reduce((a, b) => a + b, 0) };
    log(s, s.players[w].name + ' is out of cards and wins ' + s.result.total + ' chips.'); s.flash = 'Out!';
    return s;
  }

  // ===== bot =====
  function combosOf(hand) {
    const out = []; const h = hand.slice().sort((a, b) => a - b);
    const byR = {}; h.forEach(x => (byR[rank(x)] ||= []).push(x));
    h.forEach(x => out.push([x]));
    for (const r in byR) { const g = byR[r]; for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) out.push([g[i], g[j]]); if (g.length >= 3) out.push(g.slice(0, 3)); }
    if (h.length >= 5) {
      const n = h.length;
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) for (let d = c + 1; d < n; d++) for (let e = d + 1; e < n; e++) {
        const ids = [h[a], h[b], h[c], h[d], h[e]]; if (classify(ids)) out.push(ids);
      }
    }
    return out.map(ids => ({ ids, cb: classify(ids) })).filter(x => x.cb);
  }
  const strength = x => (x.cb.t > 50 ? 100 * (x.cb.t - 50) : 0) + x.ids.reduce((s, id) => s + id, 0) / x.ids.length;
  function bot(s, p) {
    const hand = s.hands[p]; let cs = combosOf(hand);
    if (s.first) cs = cs.filter(x => x.ids.includes(0));
    const minOpp = Math.min(...s.hands.map((h, i) => i === p ? 99 : h.length));
    if (!s.cur) {
      // lead: dump the biggest group of low cards, five-card hands first
      const five = cs.filter(x => x.ids.length === 5).sort((a, b) => strength(a) - strength(b));
      if (five.length) return { t: 'play', ids: five[0].ids };
      const lowRank = Math.min(...(s.first ? [0] : hand.map(rank)));
      const pick = cs.filter(x => x.ids.some(id => rank(id) === lowRank)).sort((a, b) => b.ids.length - a.ids.length || strength(a) - strength(b))[0];
      if (minOpp === 1) { const big = cs.filter(x => x.ids.length > 1)[0]; if (big) return { t: 'play', ids: big.ids }; return { t: 'play', ids: [Math.max(...hand)] }; }
      return { t: 'play', ids: pick.ids };
    }
    const ok = cs.filter(x => x.ids.length === s.cur.ids.length && beats(x.cb, s.cur.cb)).sort((a, b) => strength(a) - strength(b));
    if (!ok.length) return { t: 'pass' };
    if (minOpp === 1) return { t: 'play', ids: ok[ok.length - 1].ids };
    // hold back 2s early unless few cards left
    const cand = ok.find(x => !x.ids.some(id => rank(id) === 12) || hand.length <= 5) ;
    if (!cand) return { t: 'pass' };
    return { t: 'play', ids: cand.ids };
  }

  return { RANKS, SUITS, SUITN, rank, suit, cname, classify, beats, comboName, newRound, apply, check, bot };
})();
if (typeof module !== 'undefined') module.exports = B2;
