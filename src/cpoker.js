// ===== Chinese Poker (13 cards: front 3, middle 5, back 5) — uses Big Two card ids =====
const CP = (() => {
  const pr = id => (Math.floor(id / 4) + 1) % 13; // 0 = 2 ... 12 = A
  const su = id => id % 4;
  const RN = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
  const RNAME = ['Twos','Threes','Fours','Fives','Sixes','Sevens','Eights','Nines','Tens','Jacks','Queens','Kings','Aces'];
  const CAT = ['High card','Pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush'];
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const clone = s => JSON.parse(JSON.stringify(s));
  function log(s, t) { s.log.push(t); if (s.log.length > 40) s.log.shift(); }

  // evaluate 3 or 5 cards -> array [cat, tiebreaks...] (lexicographic compare)
  function ev(cards) {
    const rs = cards.map(pr).sort((a, b) => b - a);
    const cnt = {}; rs.forEach(r => cnt[r] = (cnt[r] || 0) + 1);
    const groups = Object.entries(cnt).map(([r, c]) => [c, +r]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
    const byGroup = groups.flatMap(([c, r]) => Array(c).fill(r));
    if (cards.length === 3) {
      if (groups[0][0] === 3) return [3, ...byGroup];
      if (groups[0][0] === 2) return [1, ...byGroup];
      return [0, ...rs];
    }
    const flush = cards.every(c => su(c) === su(cards[0]));
    const uniq = [...new Set(rs)];
    let straightHigh = -1;
    if (uniq.length === 5) { if (uniq[0] - uniq[4] === 4) straightHigh = uniq[0]; else if (uniq.join() === '12,3,2,1,0') straightHigh = 3; }
    if (straightHigh >= 0 && flush) return [8, straightHigh];
    if (groups[0][0] === 4) return [7, ...byGroup];
    if (groups[0][0] === 3 && groups[1][0] === 2) return [6, ...byGroup];
    if (flush) return [5, ...rs];
    if (straightHigh >= 0) return [4, straightHigh];
    if (groups[0][0] === 3) return [3, ...byGroup];
    if (groups[0][0] === 2 && groups[1][0] === 2) return [2, ...byGroup];
    if (groups[0][0] === 2) return [1, ...byGroup];
    return [0, ...rs];
  }
  function cmp(a, b) { for (let i = 0; i < Math.max(a.length, b.length); i++) { const x = a[i] ?? -1, y = b[i] ?? -1; if (x !== y) return x > y ? 1 : -1; } return 0; }
  function describe(cards) {
    const e = ev(cards);
    if (e[0] === 1) return 'Pair of ' + RNAME[e[1]];
    if (e[0] === 3) return 'Three ' + RNAME[e[1]];
    if (e[0] === 0) return RN[e[1]] + ' high';
    return CAT[e[0]];
  }
  const foul = (f, m, b) => cmp(ev(m), ev(b)) > 0 || cmp(ev(f), ev(m)) > 0;
  function royalty(row, cards) {
    const c = ev(cards)[0];
    if (row === 'front') return c === 3 ? 3 : 0;
    if (row === 'middle') return c === 6 ? 2 : c === 7 ? 8 : c === 8 ? 10 : 0;
    return c === 7 ? 4 : c === 8 ? 5 : 0;
  }
  function natural(set) {
    const all = [...set.front, ...set.middle, ...set.back];
    const rs = all.map(pr);
    if (new Set(rs).size === 13) return { name: 'Dragon (2 to A)', v: 13 };
    const cnt = {}; rs.forEach(r => cnt[r] = (cnt[r] || 0) + 1);
    if (Object.values(cnt).reduce((a, c) => a + Math.floor(c / 2), 0) === 6) return { name: 'Six pairs', v: 3 };
    const isFlush = cs => cs.every(c => su(c) === su(cs[0]));
    if (isFlush(set.front) && isFlush(set.middle) && isFlush(set.back)) return { name: 'Three flushes', v: 3 };
    const isStr = cs => { const u = [...new Set(cs.map(pr))].sort((a, b) => b - a); return u.length === cs.length && (u[0] - u[u.length - 1] === cs.length - 1 || (u[0] === 12 && u[1] === cs.length - 2 && u[u.length - 1] === 0)); };
    if (isStr(set.front) && isStr(set.middle) && isStr(set.back)) return { name: 'Three straights', v: 3 };
    return null;
  }

  function newRound(players, chips, round = 1) {
    const deck = shuffle([...Array(52).keys()]);
    const hands = players.map((_, i) => deck.slice(i * 13, i * 13 + 13).sort((a, b) => pr(a) - pr(b) || su(a) - su(b)));
    return { game: 'cpoker', n: players.length, players, hands, sets: players.map(() => null), turn: 0, phase: 'arrange', round,
      chips: chips || players.map(() => 0), log: ['Round ' + round + ' dealt. Arrange your 13 cards into three hands.'], result: null, flash: null, seq: 0 };
  }

  function check(s, p, set) {
    if (s.phase !== 'arrange') return 'The round is over';
    if (!set || set.front.length !== 3 || set.middle.length !== 5 || set.back.length !== 5) return 'Put 3 cards in front and 5 in the middle and back';
    const all = [...set.front, ...set.middle, ...set.back];
    if (new Set(all).size !== 13 || !all.every(c => s.hands[p].includes(c))) return 'Those are not your cards';
    if (foul(set.front, set.middle, set.back)) return 'Back must beat middle, and middle must beat front';
    return null;
  }

  function apply(s0, p, act) {
    const s = clone(s0); s.flash = null; s.seq = (s.seq || 0) + 1;
    if (act.t === 'foul') { // ran out of time: cards stay as dealt and the hand is fouled
      if (s.sets[p]) throw new Error('Already set'); const h = s.hands[p];
      s.sets[p] = { front: h.slice(10, 13), middle: h.slice(5, 10), back: h.slice(0, 5), foul: true };
      log(s, s.players[p].name + ' ran out of time and fouls this hand.');
      if (s.sets.every(Boolean)) return showdown(s);
      return s;
    }
    if (act.t !== 'set') throw new Error('Illegal');
    if (s.sets[p]) throw new Error('Already set');
    const err = check(s0, p, act); if (err) throw new Error(err);
    s.sets[p] = { front: act.front.slice(), middle: act.middle.slice(), back: act.back.slice() };
    log(s, s.players[p].name + ' has set their hands.');
    if (s.sets.every(Boolean)) return showdown(s);
    return s;
  }

  function showdown(s) {
    const n = s.n; const pts = s.players.map(() => 0); const pairs = [];
    const nat = s.sets.map(x => x.foul ? null : natural(x));
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const A = s.sets[i], B = s.sets[j]; const row = { i, j, rows: [], v: 0, note: '' };
      if (A.foul || B.foul) {
        if (A.foul && B.foul) row.v = 0; else if (A.foul) row.v = -6; else row.v = 6;
        row.note = 'foul';
      } else if (nat[i] || nat[j]) {
        const vi = nat[i] ? nat[i].v : 0, vj = nat[j] ? nat[j].v : 0;
        row.v = vi > vj ? vi : vi < vj ? -vj : 0; row.note = (vi >= vj ? nat[i] : nat[j]).name;
      } else {
        let wi = 0, wj = 0;
        for (const k of ['front', 'middle', 'back']) {
          const c = cmp(ev(A[k]), ev(B[k])); row.rows.push(c);
          if (c > 0) wi++; if (c < 0) wj++;
          if (c > 0) row.v += 1 + royalty(k, A[k]); if (c < 0) row.v -= 1 + royalty(k, B[k]);
        }
        if (wi === 3) { row.v += 3; row.note = 'scoop'; } if (wj === 3) { row.v -= 3; row.note = 'scoop'; }
      }
      pts[i] += row.v; pts[j] -= row.v; pairs.push(row);
    }
    pts.forEach((v, i) => s.chips[i] += v);
    const best = Math.max(...pts); const winner = pts.indexOf(best);
    s.phase = 'over'; s.result = { winner, gain: pts, pairs, nat, pay: pts.map(v => v < 0 ? -v : 0), total: best > 0 ? best : 0 };
    log(s, 'Showdown! ' + s.players.map((p, i) => p.name + ' ' + (pts[i] > 0 ? '+' : '') + pts[i]).join(', ') + '.');
    s.flash = 'Showdown!';
    return s;
  }

  // ----- bot: search arrangements -----
  function combos(arr, k) { const out = []; const rec = (st, cur) => { if (cur.length === k) { out.push(cur.slice()); return; } for (let i = st; i <= arr.length - (k - cur.length); i++) { cur.push(arr[i]); rec(i + 1, cur); cur.pop(); } }; rec(0, []); return out; }
  const val5 = e => e[0] * 14 + (e[1] || 0) * 0.9;
  const val3 = e => (e[0] === 3 ? 6 : e[0]) * 14 + (e[1] || 0) * 0.9;
  function arrange(hand) {
    const idx = hand.map((_, i) => i); const m5 = new Map();
    for (const c of combos(idx, 5)) { let m = 0; c.forEach(i => m |= 1 << i); const cards = c.map(i => hand[i]); const e = ev(cards); m5.set(m, { cards, e, v: val5(e) }); }
    const full = (1 << hand.length) - 1; let best = null, bv = -1e9;
    for (const [mb, B] of m5) {
      const rest = idx.filter(i => !(mb & (1 << i)));
      for (const c of combos(rest, 5)) {
        let mm = 0; c.forEach(i => mm |= 1 << i); const M = m5.get(mm);
        if (cmp(M.e, B.e) > 0) continue;
        const rf = full & ~mb & ~mm; const front = hand.filter((_, i) => rf & (1 << i)); const ef = ev(front);
        if (cmp(ef, M.e) > 0) continue;
        const v = B.v + M.v * 1.25 + val3(ef) * 1.6;
        if (v > bv) { bv = v; best = { front, middle: M.cards, back: B.cards }; }
      }
    }
    return best;
  }
  function bot(s, p) { const a = arrange(s.hands[p]); return { t: 'set', ...a }; }

  return { pr, su, RN, ev, cmp, describe, foul, natural, newRound, apply, check, bot, arrange };
})();
if (typeof module !== 'undefined') module.exports = CP;
