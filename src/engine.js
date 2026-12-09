// ===== Go-Stop engine (pure functions on plain JSON state) =====
const GS = (() => {
  const MONTHS = ['Pine','Plum','Cherry','Wisteria','Iris','Peony','Clover','Moon','Chrysanthemum','Maple','Paulownia','Rain'];
  // per month: 4 card kinds. g=gwang(bright) a=animal r=ribbon p=pi P=double pi
  const KINDS = ['grpp','arpp','grpp','arpp','arpp','arpp','arpp','gapp','arpp','arpp','gPpp','garP'];
  const RIB = {1:'hong',2:'hong',3:'hong',4:'cho',5:'cho',7:'cho',6:'cheong',9:'cheong',10:'cheong',12:'plain'};
  const GODORI = new Set([4, 12, 29]); // Feb, Apr, Aug animals (bird cards)
  // jokers (bonus cards) are ids 48+: no month, worth 2 junk, captured the moment they appear
  const isJ = id => id >= 48;
  const card = id => {
    if (id >= 48) return { id, m: 13, k: 'J', rib: null, godori: false, rain: false, pv: 2 };
    const m = Math.floor(id / 4) + 1, k = KINDS[m - 1][id % 4];
    return { id, m, k, rib: k === 'r' ? RIB[m] : null, godori: GODORI.has(id), rain: id === 44, pv: k === 'P' ? 2 : k === 'p' ? 1 : 0 };
  };
  const C = Array.from({ length: 51 }, (_, i) => card(i));
  const month = id => C[id].m;

  function shuffle(a, rnd = Math.random) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function score(cap) {
    const cs = cap.map(i => C[i]);
    const g = cs.filter(c => c.k === 'g'), a = cs.filter(c => c.k === 'a'), r = cs.filter(c => c.k === 'r');
    const pi = cs.reduce((s, c) => s + c.pv, 0);
    const parts = [];
    let gp = 0;
    if (g.length === 5) gp = 15; else if (g.length === 4) gp = 4; else if (g.length === 3) gp = g.some(c => c.rain) ? 2 : 3;
    if (gp) parts.push(['Brights ×' + g.length, gp]);
    if (a.length >= 5) parts.push(['Animals ×' + a.length, a.length - 4]);
    if (a.filter(c => c.godori).length === 3) parts.push(['Godori (3 birds)', 5]);
    if (r.length >= 5) parts.push(['Ribbons ×' + r.length, r.length - 4]);
    for (const [t, nm] of [['hong', 'Red poem ribbons'], ['cheong', 'Blue ribbons'], ['cho', 'Grass ribbons']])
      if (r.filter(c => c.rib === t).length === 3) parts.push([nm, 3]);
    if (pi >= 10) parts.push(['Junk ' + pi, pi - 9]);
    return { total: parts.reduce((s, p) => s + p[1], 0), parts, g: g.length, a: a.length, r: r.length, pi };
  }

  function newRound(players, chips, round = 1, starter = 0, rnd = Math.random, opts = {}) {
    const nj = Math.max(0, Math.min(3, opts.jokers || 0));
    const n = players.length;
    for (let tries = 0; tries < 50; tries++) {
      const deck = shuffle([...Array(48 + nj).keys()], rnd);
      const hn = n === 2 ? 10 : 7, tn = n === 2 ? 8 : 6;
      const hands = players.map(() => deck.splice(0, hn).sort((a, b) => a - b));
      const table = deck.splice(0, tn);
      const lead = [];
      // a joker dealt face up goes to the player who leads, and the table gets another card
      for (let k = 0; k < table.length; k++) while (isJ(table[k]) && deck.length) { lead.push(table[k]); table[k] = deck.shift(); }
      const cnt = {}; table.forEach(i => cnt[month(i)] = (cnt[month(i)] || 0) + 1);
      if (Object.values(cnt).some(v => v === 4)) continue; // redeal
      return {
        game: 'gostop', n, players, hands, table, stock: deck, cap: players.map((_, i) => i === starter ? lead.slice() : []), jokers: nj,
        turn: starter, starter, phase: 'play', pend: null, go: players.map(() => 0), goScore: players.map(() => 0),
        shake: players.map(() => 0), shaken: [], ppuk: [], log: ['Round ' + round + ' dealt. ' + players[starter].name + ' leads.'],
        round, chips: chips || players.map(() => 0), result: null, flash: null, seq: 0
      };
    }
  }

  const clone = s => JSON.parse(JSON.stringify(s));
  const threshold = s => s.n === 2 ? 7 : 3;
  const tm = (s, m) => s.table.filter(i => month(i) === m);
  const rm = (arr, ids) => ids.forEach(id => { const k = arr.indexOf(id); if (k >= 0) arr.splice(k, 1); });
  const nm = (s, p) => s.players[p].name;
  const cname = id => isJ(id) ? 'Joker' : MONTHS[C[id].m - 1] + ' ' + ({ g: 'bright', a: 'animal', r: 'ribbon', p: 'junk', P: 'double junk' })[C[id].k];
  function log(s, t) { s.log.push(t); if (s.log.length > 40) s.log.shift(); }

  function steal(s, p, why) {
    let got = 0;
    for (let o = 0; o < s.n; o++) {
      if (o === p) continue;
      const pis = s.cap[o].filter(i => C[i].pv > 0).sort((x, y) => C[x].pv - C[y].pv);
      if (pis.length) { rm(s.cap[o], [pis[0]]); s.cap[p].push(pis[0]); got++; }
    }
    log(s, nm(s, p) + ' — ' + why + '! takes a junk card from each opponent.');
    s.flash = why;
  }

  // Legal moves for player p
  function legal(s, p) {
    if (s.phase === 'play' && s.turn === p) return s.hands[p].map(id => ({ t: 'play', id }));
    if (s.phase === 'choose' && s.turn === p) return s.pend.opts.map(id => ({ t: 'pick', id }));
    if (s.phase === 'gostop' && s.turn === p) return [{ t: 'go' }, { t: 'stop' }];
    return [];
  }

  function apply(s0, p, act) {
    const s = clone(s0); s.flash = null; s.seq = (s.seq || 0) + 1;
    if (s.turn !== p) throw new Error('Not your turn');
    if (act.t === 'play' && s.phase === 'play' && isJ(act.id)) {
      // a joker from the hand: keep it as junk, draw a card from the pile, and play again
      const h = act.id; if (!s.hands[p].includes(h)) throw new Error('Card not in hand');
      rm(s.hands[p], [h]); s.cap[p].push(h); s.last = { p, got: [h] };
      let msg = nm(s, p) + ' plays a joker (2 junk)';
      if (s.stock.length) { s.hands[p].push(s.stock.shift()); s.hands[p].sort((a, b) => a - b); msg += ', draws a card and plays again'; }
      log(s, msg + '.'); s.flash = 'Joker!';
      if (!s.hands[p].length) return nextTurn(s);
      return s;
    }
    if (act.t === 'play' && s.phase === 'play') {
      const h = act.id; if (!s.hands[p].includes(h)) throw new Error('Card not in hand');
      rm(s.hands[p], [h]);
      const M = month(h);
      if (s.hands[p].filter(i => month(i) === M).length === 2 && tm(s, M).length === 0 && !s.shaken.includes(M)) {
        s.shake[p]++; s.shaken.push(M); log(s, nm(s, p) + ' shakes three ' + MONTHS[M - 1] + ' cards (score ×2).');
      }
      s.pend = { h, M, hm: tm(s, M).slice(), take: [], laid: false, f: null };
      log(s, nm(s, p) + ' plays ' + cname(h) + '.');
      const hm = s.pend.hm;
      if (hm.length === 0) { s.table.push(h); s.pend.laid = true; }
      else if (hm.length === 1) { s.pend.take = [h, hm[0]]; rm(s.table, hm); }
      else if (hm.length === 3) { s.pend.take = [h, ...hm]; rm(s.table, hm); s.pend.eat4 = true; }
      else {
        if (C[hm[0]].k === C[hm[1]].k && C[hm[0]].rib === C[hm[1]].rib) { s.pend.take = [h, hm[0]]; rm(s.table, [hm[0]]); }
        else { s.phase = 'choose'; s.pend.stage = 'hand'; s.pend.opts = hm.slice(); return s; }
      }
      return flip(s, p);
    }
    if (act.t === 'pick' && s.phase === 'choose') {
      const pd = s.pend; if (!pd.opts.includes(act.id)) throw new Error('Bad pick');
      s.phase = 'play';
      if (pd.stage === 'hand') { pd.take = [pd.h, act.id]; rm(s.table, [act.id]); pd.opts = null; return flip(s, p); }
      pd.ftake = [pd.f, act.id]; rm(s.table, [act.id]); pd.opts = null; return finish(s, p);
    }
    if ((act.t === 'go' || act.t === 'stop') && s.phase === 'gostop') {
      if (act.t === 'stop') return endRound(s, p);
      s.go[p]++; s.goScore[p] = score(s.cap[p]).total;
      log(s, nm(s, p) + ' calls GO ×' + s.go[p] + '!'); s.flash = s.go[p] + ' Go!';
      s.phase = 'play'; return nextTurn(s);
    }
    throw new Error('Illegal action');
  }

  function flip(s, p) {
    const pd = s.pend;
    // a joker turned up from the pile is kept as junk, and the next card is flipped
    while (s.stock.length && isJ(s.stock[0])) { const j = s.stock.shift(); s.cap[p].push(j); log(s, nm(s, p) + ' flips a joker (2 junk) and flips again.'); s.flash = 'Joker!'; }
    if (!s.stock.length) { pd.f = null; return finish(s, p); }
    const f = s.stock.shift(); pd.f = f; const F = month(f);
    log(s, nm(s, p) + ' flips ' + cname(f) + '.');
    if (F === pd.M) {
      if (pd.laid) { rm(s.table, [pd.h]); pd.ftake = [pd.h, f]; pd.special = 'Kiss (jjok)'; }
      else if (pd.hm.length === 1) { s.table.push(...pd.take, f); pd.take = []; pd.special = 'ppuk'; s.ppuk.push(F); }
      else if (pd.hm.length === 2) { const rest = tm(s, F); rm(s.table, rest); pd.ftake = [f, ...rest]; pd.special = 'Ttadak'; }
      else { s.table.push(f); }
      return finish(s, p);
    }
    const fm = tm(s, F);
    if (fm.length === 0) s.table.push(f);
    else if (fm.length === 1) { pd.ftake = [f, fm[0]]; rm(s.table, fm); }
    else if (fm.length === 3) { pd.ftake = [f, ...fm]; rm(s.table, fm); pd.feat4 = true; }
    else if (C[fm[0]].k === C[fm[1]].k && C[fm[0]].rib === C[fm[1]].rib) { pd.ftake = [f, fm[0]]; rm(s.table, [fm[0]]); }
    else { s.phase = 'choose'; pd.stage = 'flip'; pd.opts = fm.slice(); return s; }
    return finish(s, p);
  }

  function finish(s, p) {
    const pd = s.pend; const got = [...(pd.take || []), ...(pd.ftake || [])];
    s.cap[p].push(...got);
    if (got.length) log(s, nm(s, p) + ' captures ' + got.length + ' cards.');
    if (pd.special === 'ppuk') { log(s, nm(s, p) + ' is stuck — Ppuk! Three ' + MONTHS[pd.M - 1] + ' cards stay on the table.'); s.flash = 'Ppuk!'; }
    if (pd.special && pd.special !== 'ppuk') steal(s, p, pd.special);
    for (const [flag, Mo] of [[pd.eat4, pd.M], [pd.feat4, pd.f != null ? month(pd.f) : 0]])
      if (flag) { const wasP = s.ppuk.includes(Mo); s.ppuk = s.ppuk.filter(x => x !== Mo); steal(s, p, wasP ? 'Ppuk eaten' : 'Took all four'); }
    if (!s.table.length && got.length && (s.stock.length || s.hands.some(h => h.length))) steal(s, p, 'Sweep (sseul)');
    s.pend = null; s.last = { p, got };
    const sc = score(s.cap[p]).total;
    const last = s.hands.every(h => !h.length);
    if (sc >= threshold(s) && sc > s.goScore[p]) {
      if (!s.hands[p].length || last) return endRound(s, p);
      s.phase = 'gostop'; s.flash = s.flash || (sc + ' points!'); return s;
    }
    return nextTurn(s);
  }

  function nextTurn(s) {
    if (s.hands.every(h => !h.length)) {
      // deck exhausted: last Go caller wins, else draw (nagari)
      const goers = s.players.map((_, i) => i).filter(i => s.go[i] > 0);
      if (goers.length) return endRound(s, goers[goers.length - 1]);
      s.phase = 'over'; s.result = { draw: true }; log(s, 'No one stopped — draw (nagari).'); return s;
    }
    s.turn = (s.turn + 1) % s.n; s.phase = 'play'; return s;
  }

  function settle(s, w) {
    const sw = score(s.cap[w]); const g = s.go[w];
    let base = sw.total + Math.min(g, 2);
    let mult = g >= 3 ? 2 ** (g - 2) : 1;
    mult *= 2 ** s.shake[w];
    const lines = [], pay = s.players.map(() => 0);
    for (let o = 0; o < s.n; o++) {
      if (o === w) continue;
      const so = score(s.cap[o]); let m = mult; const why = [];
      if (sw.pi >= 10 && so.pi <= 5) { m *= 2; why.push('junk-bak'); }
      if (sw.g >= 3 && so.g === 0) { m *= 2; why.push('bright-bak'); }
      if (sw.a >= 7) { m *= 2; why.push('animal-bak'); }
      pay[o] = base * m; lines.push({ o, amt: base * m, why });
    }
    // go-bak: a loser who called Go pays for everyone
    const gb = s.players.map((_, i) => i).filter(i => i !== w && s.go[i] > 0);
    if (gb.length && s.n > 2) { const t = pay.reduce((a, b) => a + b, 0); pay.fill(0); pay[gb[0]] = t; }
    return { base, mult, pay, lines, gobak: gb.length && s.n > 2 ? gb[0] : null, score: sw };
  }

  function endRound(s, w) {
    const r = settle(s, w); s.phase = 'over'; s.turn = w;
    s.result = { winner: w, ...r };
    r.pay.forEach((v, i) => { s.chips[i] -= v; s.chips[w] += v; });
    log(s, nm(s, w) + ' stops and wins ' + r.pay.reduce((a, b) => a + b, 0) + ' points.'); s.flash = 'Stop!';
    return s;
  }

  // ===== Simple bot =====
  const VAL = id => { const c = C[id]; return c.k === 'g' ? 6 : c.godori ? 4 : c.k === 'a' ? 2.5 : c.k === 'r' ? (c.rib !== 'plain' ? 3 : 2) : c.pv; };
  function bot(s, p) {
    if (s.phase === 'gostop') {
      const sc = score(s.cap[p]).total; const opp = Math.max(...s.cap.map((c, i) => i === p ? 0 : score(c).total));
      return { t: (s.stock.length > 8 && s.hands[p].length > 2 && opp < threshold(s) - 1 && s.go[p] < 2) ? 'go' : 'stop' };
    }
    if (s.phase === 'choose') return { t: 'pick', id: s.pend.opts.slice().sort((a, b) => VAL(b) - VAL(a))[0] };
    let best = null, bv = -1e9;
    for (const id of s.hands[p]) {
      if (isJ(id)) return { t: 'play', id };
      const ms = tm(s, month(id)); let v;
      if (ms.length) v = 10 + VAL(id) + Math.max(...ms.map(VAL)) + (ms.length === 3 ? 8 : 0);
      else v = -VAL(id) + (s.hands[p].filter(i => month(i) === month(id)).length > 1 ? 1 : 0);
      v += Math.random() * 0.5;
      if (v > bv) { bv = v; best = id; }
    }
    return { t: 'play', id: best };
  }

  return { C, MONTHS, isJ, month, score, newRound, apply, legal, bot, threshold, settle, cname };
})();
if (typeof module !== 'undefined') module.exports = GS;
