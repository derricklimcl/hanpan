// ===== Mahjong engine: Hong Kong, Malaysian, Taiwanese 16-tile, Riichi =====
const MJ = (() => {
  const VARIANTS = {
    hk: { name: 'Hong Kong', hand: 13, flowers: true, animals: false, min: 3, cap: 13, unit: 'faan' },
    my: { name: 'Malaysian', hand: 13, flowers: true, animals: true, min: 1, cap: 5, unit: 'tai' },
    tw: { name: 'Taiwanese', hand: 16, flowers: true, animals: false, min: 0, cap: 99, unit: 'tai', reserve: 16 },
    riichi: { name: 'Riichi', hand: 13, flowers: false, animals: false, min: 1, cap: 99, unit: 'han' },
  };
  const WINDS = ['East', 'South', 'West', 'North'];
  const DRAG = ['White', 'Green', 'Red'];
  const BONUS = ['Plum', 'Orchid', 'Chrysanthemum', 'Bamboo', 'Spring', 'Summer', 'Autumn', 'Winter', 'Cat', 'Mouse', 'Rooster', 'Centipede'];
  const type = i => i < 136 ? i >> 2 : 34 + (i - 136);
  const isBonus = i => i >= 136;
  const suitOf = t => t < 27 ? Math.floor(t / 9) : 3;
  const num = t => t % 9 + 1;
  const isHonor = t => t >= 27;
  const isTermHon = t => t >= 27 || num(t) === 1 || num(t) === 9;
  const SUITN = ['Characters', 'Dots', 'Bamboo'];
  const tname = t => t < 27 ? num(t) + ' ' + SUITN[suitOf(t)] : t < 31 ? WINDS[t - 27] + ' wind' : t < 34 ? DRAG[t - 31] + ' dragon' : BONUS[t - 34];
  const iname = i => tname(type(i));
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const clone = s => JSON.parse(JSON.stringify(s));
  const sortHand = h => h.sort((a, b) => type(a) - type(b) || a - b);
  function log(s, t) { s.log.push(t); if (s.log.length > 50) s.log.shift(); }
  const nm = (s, p) => s.players[p].name;
  const seatWind = (s, p) => (p - s.dealer + 4) % 4; // 0 = East

  // ----- hand decomposition -----
  function counts(types) { const c = new Array(34).fill(0); types.forEach(t => c[t]++); return c; }
  function decomp(c, need) {
    const out = [];
    const sets = [];
    function rec(pairT) {
      let i = 0; while (i < 34 && !c[i]) i++;
      if (i === 34) { if (sets.length === need && pairT !== null) out.push({ sets: sets.slice(), pair: pairT }); return; }
      if (c[i] >= 3 && sets.length < need) { c[i] -= 3; sets.push({ k: 'pung', t: i }); rec(pairT); sets.pop(); c[i] += 3; }
      if (i < 27 && num(i) <= 7 && c[i + 1] && c[i + 2] && sets.length < need) { c[i]--; c[i + 1]--; c[i + 2]--; sets.push({ k: 'chow', t: i }); rec(pairT); sets.pop(); c[i]++; c[i + 1]++; c[i + 2]++; }
      if (c[i] >= 2 && pairT === null) { c[i] -= 2; rec(i); c[i] += 2; }
    }
    rec(null);
    return out;
  }
  const ORPH = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
  function special(c, nMelds, v) {
    const r = [];
    const total = c.reduce((a, b) => a + b, 0);
    if (nMelds === 0 && total === 14 && v !== 'tw') {
      if (ORPH.every(t => c[t] >= 1) && ORPH.reduce((a, t) => a + c[t], 0) === 14) r.push({ special: 'kokushi' });
      if ((v === 'riichi' || v === 'my') && c.filter(x => x === 2).length === 7) r.push({ special: 'chiitoi' });
    }
    return r;
  }
  function structural(types, nMelds, v) {
    const need = VARIANTS[v].hand / 3 | 0; // 4 or 5
    const c = counts(types);
    return [...decomp(c.slice(), need - nMelds), ...special(c, nMelds, v)];
  }
  function waits(s, p) {
    const ht = s.hands[p].map(type); const res = [];
    for (let t = 0; t < 34; t++) { if (ht.filter(x => x === t).length >= 4) continue; if (structural([...ht, t], s.melds[p].length, s.v).length) res.push(t); }
    return res;
  }
  function waitsOf(types, nMelds, v) { const res = []; for (let t = 0; t < 34; t++) if (structural([...types, t], nMelds, v).length) res.push(t); return res; }

  // ----- scoring -----
  const doraOf = t => t < 27 ? (num(t) === 9 ? t - 8 : t + 1) : t < 31 ? (t === 30 ? 27 : t + 1) : (t === 33 ? 31 : t + 1);
  function evalWin(s, p, winTile, how) {
    const v = s.v, V = VARIANTS[v];
    const hand = s.hands[p].slice(); if (how.ron) hand.push(winTile);
    const ht = hand.map(type), wt = type(winTile);
    const melds = s.melds[p];
    const opts = structural(ht, melds.length, v);
    if (!opts.length) return null;
    let best = null;
    for (const d of opts) {
      const r = scoreHand(s, p, d, wt, how, melds, ht);
      if (r && (!best || r.value > best.value)) best = r;
    }
    return best;
  }

  function scoreHand(s, p, d, wt, how, melds, ht) {
    const v = s.v, V = VARIANTS[v];
    const sw = 27 + seatWind(s, p), rw = 27 + s.roundWind;
    const concealed = melds.every(m => !m.open);
    const items = [];
    const add = (n, x) => items.push([n, x]);
    const fl = s.flowers[p].map(type);
    const flowersOnly = fl.filter(t => t < 42);
    const seat = seatWind(s, p);
    if (d.special) {
      if (d.special === 'kokushi') {
        if (v === 'riichi') return finishRiichi(s, p, [['Thirteen orphans', 13]], how, 0, true);
        add('Thirteen orphans', V.cap === 99 ? 16 : V.cap); return finish(s, p, items, how);
      }
      if (d.special === 'chiitoi') {
        if (v === 'riichi') { const it = [['Seven pairs', 2]]; riichiCommon(s, p, it, how, concealed, ht, wt); return finishRiichi(s, p, it, how, 25); }
        add('Seven pairs', 1); bonusItems(s, p, add, fl, seat, how); return finish(s, p, items, how);
      }
    }
    const sets = [
      ...melds.map(m => ({ k: m.k === 'chow' ? 'chow' : 'pung', kong: m.k === 'kong', t: m.t, open: m.open })),
      ...d.sets.map(x => ({ k: x.k, t: x.t, open: false })),
    ];
    // a pung finished by a discard counts as open
    if (how.ron && d.pair !== wt && !d.sets.some(x => x.k === 'chow' && wt >= x.t && wt <= x.t + 2)) {
      const ps = sets.find(x => !x.open && x.k === 'pung' && x.t === wt); if (ps) ps.open = true;
    }
    const pungs = sets.filter(x => x.k === 'pung'), chows = sets.filter(x => x.k === 'chow');
    const allT = [...sets.map(x => x.t), d.pair];
    const suits = new Set(allT.filter(t => t < 27).map(suitOf));
    const honors = allT.some(isHonor);
    const dragP = pungs.filter(x => x.t >= 31).length, windP = pungs.filter(x => x.t >= 27 && x.t <= 30).length;
    const cPungs = pungs.filter(x => !x.open).length;
    const allChow = pungs.length === 0, allPung = chows.length === 0;
    const half = suits.size === 1 && honors, full = suits.size === 1 && !honors, allHon = suits.size === 0;
    const bigDr = dragP === 3, smallDr = dragP === 2 && d.pair >= 31;
    const bigW = windP === 4, smallW = windP === 3 && d.pair >= 27 && d.pair <= 30;

    if (v === 'riichi') {
      const it = [];
      // yakuman
      if (bigDr) it.push(['Big three dragons', 13]);
      if (bigW || smallW) it.push([bigW ? 'Big four winds' : 'Little four winds', 13]);
      if (allHon) it.push(['All honors', 13]);
      if (cPungs === 4) it.push(['Four concealed triplets', 13]);
      if (it.length) return finishRiichi(s, p, it, how, 0, true);
      riichiCommon(s, p, it, how, concealed, ht, wt);
      const pinfu = concealed && allChow && !(d.pair >= 31 || d.pair === sw || d.pair === rw) &&
        d.sets.some(x => x.k === 'chow' && ((wt === x.t && num(x.t) !== 7) || (wt === x.t + 2 && num(x.t) !== 1)));
      if (pinfu) it.push(['Pinfu', 1]);
      if (!ht.concat(melds.flatMap(m => m.tiles.map(type))).some(isTermHon)) it.push(['All simples', 1]);
      pungs.forEach(x => { if (x.t >= 31) it.push([DRAG[x.t - 31] + ' dragon', 1]); if (x.t === sw) it.push(['Seat wind', 1]); if (x.t === rw) it.push(['Round wind', 1]); });
      if (concealed) { const cs = d.sets.filter(x => x.k === 'chow').map(x => x.t); if (cs.some((t, i) => cs.indexOf(t) !== i)) it.push(['Pure double chow', 1]); }
      if (allPung) it.push(['All triplets', 2]);
      if (cPungs === 3) it.push(['Three concealed triplets', 2]);
      if (smallDr) it.push(['Little three dragons', 2]);
      if (half) it.push(['Half flush', concealed ? 3 : 2]);
      if (full) it.push(['Full flush', concealed ? 6 : 5]);
      for (let su = 0; su < 3; su++) if ([0, 3, 6].every(o => chows.some(x => x.t === su * 9 + o))) it.push(['Pure straight', concealed ? 2 : 1]);
      for (let n = 0; n < 7; n++) if ([0, 1, 2].every(su => chows.some(x => x.t === su * 9 + n))) it.push(['Mixed triple chow', concealed ? 2 : 1]);
      // fu
      let fu = 20;
      if (pinfu && how.tsumo) fu = 20;
      else {
        if (concealed && how.ron) fu += 10;
        if (how.tsumo) fu += 2;
        sets.forEach(x => { if (x.k !== 'pung') return; let f = x.open ? 2 : 4; if (isTermHon(x.t)) f *= 2; if (x.kong) f *= 4; fu += f; });
        if (d.pair >= 31 || d.pair === sw) fu += 2; if (d.pair === rw) fu += 2;
        if (d.pair === wt) fu += 2;
        fu = Math.max(30, Math.ceil(fu / 10) * 10);
      }
      return finishRiichi(s, p, it, how, fu);
    }

    // Chinese-style faan / tai
    if (v === 'hk') {
      if (how.tsumo) add('Self-drawn', 1);
      if (concealed) add('Concealed hand', 1);
      if (allChow) add('All chows', 1);
      if (allPung) add('All pungs', 3);
      if (half) add('Half flush', 3); if (full) add('Full flush', 7); if (allHon) add('All honors', 10);
      pungs.forEach(x => { if (x.t >= 31 && !bigDr && !smallDr) add(DRAG[x.t - 31] + ' dragon pung', 1); if (x.t === sw) add('Seat wind pung', 1); if (x.t === rw) add('Round wind pung', 1); });
      if (smallDr) add('Little three dragons', 5); if (bigDr) add('Big three dragons', 8);
      if (smallW) add('Little four winds', 6); if (bigW) add('Big four winds', 13);
      if (cPungs === 4) add('Four concealed pungs', 13);
      bonusItems(s, p, add, fl, seat, how);
    } else if (v === 'my') {
      if (how.tsumo) add('Self-drawn', 1);
      if (allChow && !honors) add('All chows', 1);
      if (allPung) add('All pungs', 2);
      if (half) add('Half flush', 2); if (full) add('Full flush', 4); if (allHon) add('All honors', 5);
      pungs.forEach(x => { if (x.t >= 31) add(DRAG[x.t - 31] + ' dragon pung', 1); if (x.t === sw) add('Seat wind pung', 1); if (x.t === rw) add('Round wind pung', 1); });
      if (smallDr) add('Little three dragons', 2); if (bigDr) add('Big three dragons', 5);
      if (smallW || bigW) add(bigW ? 'Big four winds' : 'Little four winds', 5);
      bonusItems(s, p, add, fl, seat, how);
    } else if (v === 'tw') {
      if (p === s.dealer) add('Dealer', 1);
      if (concealed && how.tsumo) add('Concealed self-drawn', 3);
      else { if (how.tsumo) add('Self-drawn', 1); if (concealed) add('Concealed hand', 1); }
      if (allChow && !honors && !fl.length) add('All chows', 2);
      if (allPung) add('All pungs', 4);
      if (half) add('Half flush', 4); if (full) add('Full flush', 8); if (allHon) add('All honors', 16);
      pungs.forEach(x => { if (x.t >= 31 && !bigDr && !smallDr) add(DRAG[x.t - 31] + ' dragon pung', 1); if (x.t === sw) add('Seat wind pung', 1); if (x.t === rw) add('Round wind pung', 1); });
      if (smallDr) add('Little three dragons', 4); if (bigDr) add('Big three dragons', 8);
      if (smallW) add('Little four winds', 8); if (bigW) add('Big four winds', 16);
      if (cPungs >= 3) add(cPungs + ' concealed pungs', cPungs === 3 ? 2 : cPungs === 4 ? 5 : 8);
      bonusItems(s, p, add, fl, seat, how);
    }
    return finish(s, p, items, how);
  }

  function bonusItems(s, p, add, fl, seat, how) {
    const v = s.v;
    if (VARIANTS[v].flowers) {
      const fls = fl.filter(t => t >= 34 && t < 38), sea = fl.filter(t => t >= 38 && t < 42), ani = fl.filter(t => t >= 42);
      if (fls.includes(34 + seat)) add('Own flower', 1);
      if (sea.includes(38 + seat)) add('Own season', 1);
      if (fls.length === 4) add('All four flowers', v === 'hk' ? 2 : 1);
      if (sea.length === 4) add('All four seasons', v === 'hk' ? 2 : 1);
      if (ani.length) add('Animals ×' + ani.length, ani.length);
      if (!fl.length && v !== 'tw') add('No flowers', 1);
    }
    if (how.last) add('Win on the last tile', 1);
    if (how.rinshan) add('Win on a kong replacement', 1);
  }
  function finish(s, p, items, how) {
    const V = VARIANTS[s.v];
    let total = items.reduce((a, x) => a + x[1], 0);
    const capped = total > V.cap; if (capped) total = V.cap;
    if (total < V.min) return { ok: false, total, items, value: total, short: true };
    let units;
    if (s.v === 'hk') units = [1, 1, 1, 1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48][Math.min(13, total)];
    else if (s.v === 'my') units = 2 ** (total - 1);
    else units = 2 + total;
    return { ok: true, total, items, units, value: units, capped, how };
  }
  function riichiCommon(s, p, it, how, concealed, ht, wt) {
    if (s.riichi[p]) it.push(['Riichi', 1]);
    if (concealed && how.tsumo) it.push(['Fully concealed self-draw', 1]);
    if (how.last) it.push([how.tsumo ? 'Last tile draw' : 'Last discard', 1]);
    if (how.rinshan) it.push(['After a kong', 1]);
  }
  function finishRiichi(s, p, it, how, fu, yakuman) {
    let han = it.reduce((a, x) => a + x[1], 0);
    if (han < 1) return { ok: false, total: 0, items: it, value: 0, short: true, noYaku: true };
    let dora = 0;
    if (!yakuman) {
      const all = [...s.hands[p], ...(how.ron ? [how.tile] : []), ...s.melds[p].flatMap(m => m.tiles)].map(type);
      const dts = s.doraInd.slice(0, 1 + s.kongs).map(i => doraOf(type(i)));
      dora = all.filter(t => dts.includes(t)).length;
      if (s.riichi[p]) { const uts = s.uraInd.slice(0, 1 + s.kongs).map(i => doraOf(type(i))); dora += all.filter(t => uts.includes(t)).length; }
      if (dora) it = [...it, ['Dora', dora]];
      han += dora;
    }
    let basic, label = '';
    if (yakuman || han >= 13) { basic = 8000; label = 'Yakuman'; }
    else if (han >= 11) { basic = 6000; label = 'Sanbaiman'; }
    else if (han >= 8) { basic = 4000; label = 'Baiman'; }
    else if (han >= 6) { basic = 3000; label = 'Haneman'; }
    else { basic = fu * 2 ** (han + 2); if (han >= 5 || basic >= 2000) { basic = 2000; label = 'Mangan'; } }
    return { ok: true, total: han, fu, items: it, basic, label, value: basic, how };
  }

  // ----- round setup -----
  function buildWall(v) {
    const V = VARIANTS[v]; const w = [...Array(136).keys()];
    if (V.flowers) for (let i = 136; i < 144; i++) w.push(i);
    if (V.animals) for (let i = 144; i < 148; i++) w.push(i);
    return shuffle(w);
  }
  function newRound(players, chips, round = 1, starter = 0, v = 'hk', dealer, roundWind = 0) {
    if (dealer == null) dealer = starter || 0;
    const V = VARIANTS[v];
    const wall = buildWall(v);
    const s = { game: 'mahjong', v, n: 4, players, round, dealer, roundWind, turn: dealer,
      hands: [[], [], [], []], melds: [[], [], [], []], flowers: [[], [], [], []], discards: [[], [], [], []],
      wall, dead: [], doraInd: [], uraInd: [], kongs: 0, riichi: [false, false, false, false], pot: 0,
      chips: chips || players.map(() => v === 'riichi' ? 25000 : 0), phase: 'discard', claim: null, drawn: null, drew: true,
      last: null, log: [], result: null, flash: null, seq: 0, rinshan: false, dealerStreak: 0 };
    if (v === 'riichi') { s.doraInd = wall.splice(0, 5); s.uraInd = wall.splice(0, 5); s.dead = wall.splice(0, 4); }
    for (let k = 0; k < V.hand; k++) for (let i = 0; i < 4; i++) s.hands[(dealer + i) % 4].push(wall.shift());
    s.hands[dealer].push(wall.shift());
    for (let i = 0; i < 4; i++) replaceBonus(s, (dealer + i) % 4, true);
    s.hands.forEach(sortHand);
    s.drawn = s.hands[dealer][s.hands[dealer].length - 1];
    log(s, VARIANTS[v].name + ' mahjong, round ' + round + '. ' + WINDS[roundWind] + ' round; ' + nm(s, dealer) + ' deals and starts.');
    return s;
  }
  function drawBack(s) { if (s.v === 'riichi') { const t = s.dead.shift(); if (s.wall.length) s.dead.push(s.wall.pop()); return t; } return s.wall.pop(); }
  function replaceBonus(s, p, quiet) {
    let got = null;
    for (;;) {
      const b = s.hands[p].find(isBonus); if (b == null) break;
      s.hands[p] = s.hands[p].filter(x => x !== b); s.flowers[p].push(b);
      if (!quiet) log(s, nm(s, p) + ' reveals ' + iname(b) + '.');
      checkBite(s, p, b);
      if (!s.wall.length) return null;
      got = drawBack(s); s.hands[p].push(got);
    }
    return got;
  }
  function checkBite(s, p, b) {
    if (s.v !== 'my' || type(b) < 42) return;
    const a = s.flowers[p].map(type); const t = type(b);
    const pair = t === 42 || t === 43 ? [42, 43] : [44, 45];
    if (pair.every(x => a.includes(x))) {
      for (let o = 0; o < 4; o++) if (o !== p) { s.chips[o] -= 1; s.chips[p] += 1; }
      log(s, nm(s, p) + ' completes ' + BONUS[pair[0] - 34] + ' + ' + BONUS[pair[1] - 34] + ': everyone pays 1.'); s.flash = 'Animal bite!';
    }
  }
  const reserve = s => VARIANTS[s.v].reserve || 0;

  // draw for player p at start of turn
  function drawFor(s, p) {
    if (s.wall.length <= reserve(s)) return exhaust(s);
    s.turn = p; s.phase = 'discard'; s.rinshan = false; s.drew = true;
    let t = s.wall.shift(); s.hands[p].push(t);
    if (isBonus(t)) { const r = replaceBonus(s, p); t = r; if (r == null) return exhaust(s); }
    sortHand(s.hands[p]); s.drawn = t; s.lastDraw = s.wall.length <= reserve(s);
    return s;
  }
  function exhaust(s) {
    s.phase = 'over'; s.result = { draw: true, pay: [0, 0, 0, 0] };
    if (s.v === 'riichi') {
      const ten = [0, 1, 2, 3].filter(p => waits(s, p).length);
      if (ten.length && ten.length < 4) { const g = 3000 / ten.length, l = 3000 / (4 - ten.length); for (let p = 0; p < 4; p++) { const d = ten.includes(p) ? g : -l; s.chips[p] += d; s.result.pay[p] = -d; } }
      s.result.tenpai = ten;
    }
    log(s, 'The wall is exhausted. Draw.'); s.flash = 'Draw';
    return s;
  }

  // ----- actions available -----
  function selfOptions(s, p) {
    if (s.phase !== 'discard' || s.turn !== p) return null;
    const o = { tsumo: null, kongs: [], riichi: [], forced: null };
    if (s.drew && s.drawn != null) {
      const w = evalWin(s, p, s.drawn, { tsumo: true, rinshan: s.rinshan, last: s.lastDraw });
      if (w && w.ok) o.tsumo = w;
    }
    const ht = s.hands[p].map(type); const c = counts(ht);
    if (s.drew && s.wall.length > reserve(s)) {
      for (let t = 0; t < 34; t++) {
        if (c[t] === 4 && (!s.riichi[p] || type(s.drawn) === t)) o.kongs.push({ t, kind: 'concealed' });
        if (c[t] >= 1 && !s.riichi[p] && s.melds[p].some(m => m.k === 'pung' && m.t === t)) o.kongs.push({ t, kind: 'added' });
      }
    }
    if (s.v === 'riichi' && !s.riichi[p] && s.melds[p].every(m => !m.open) && s.chips[p] >= 1000 && s.wall.length >= 4) {
      const seen = new Set();
      for (const id of s.hands[p]) { const t = type(id); if (seen.has(t)) continue; seen.add(t);
        const rest = s.hands[p].filter(x => x !== id).map(type);
        if (waitsOf(rest, s.melds[p].length, s.v).length) o.riichi.push(id); }
    }
    if (s.riichi[p]) o.forced = s.drawn;
    return o;
  }
  function claimOptions(s, p, tile, from) {
    const t = type(tile); const o = [];
    const ht = s.hands[p].map(type); const c = counts(ht);
    const how = { ron: true, tile, last: s.wall.length <= reserve(s) };
    const w = evalWin(s, p, tile, how);
    let furiten = false;
    if (w && w.ok && s.v === 'riichi') { const ws = waits(s, p); furiten = s.discards[p].some(d => ws.includes(type(d))); }
    if (w && w.ok && !furiten) o.push({ k: 'ron', w });
    if (!s.riichi[p] && s.wall.length > reserve(s)) {
      if (c[t] >= 2) o.push({ k: 'pung' });
      if (c[t] >= 3) o.push({ k: 'kong' });
      if (p === (from + 1) % 4 && t < 27) {
        for (const st of [t - 2, t - 1, t]) {
          if (st < 0 || suitOf(st) !== suitOf(t) || num(st) > 7 || suitOf(st + 2) !== suitOf(t)) continue;
          const need = [st, st + 1, st + 2].filter(x => x !== t);
          if (need.every(x => c[x] >= 1)) o.push({ k: 'chow', st });
        }
      }
    }
    return o;
  }

  function startClaims(s, from, tile) {
    const q = [];
    const order = [1, 2, 3].map(k => (from + k) % 4);
    const opts = order.map(p => ({ p, o: claimOptions(s, p, tile, from) })).filter(x => x.o.length);
    opts.filter(x => x.o.some(o => o.k === 'ron')).forEach(x => q.push(x));
    opts.filter(x => !x.o.some(o => o.k === 'ron') && x.o.some(o => o.k === 'pung')).forEach(x => q.push(x));
    opts.filter(x => !q.includes(x)).forEach(x => q.push(x));
    if (!q.length) return drawFor(s, (from + 1) % 4);
    s.phase = 'claim'; s.claim = { tile, from, q: q.map(x => ({ p: x.p, o: x.o.map(o => ({ k: o.k, st: o.st })) })), i: 0 };
    s.turn = q[0].p;
    return s;
  }

  // ----- apply -----
  function apply(s0, p, act) {
    const s = clone(s0); s.flash = null; s.seq = (s.seq || 0) + 1;
    if (s.turn !== p) throw new Error('Not your turn');
    if (s.phase === 'discard') {
      const o = selfOptions(s, p);
      if (act.t === 'tsumo') { if (!o.tsumo) throw new Error('Cannot win'); return win(s, p, null, o.tsumo); }
      if (act.t === 'kong') {
        const k = o.kongs.find(x => x.t === act.tt); if (!k) throw new Error('No kong');
        if (k.kind === 'concealed') { const tiles = s.hands[p].filter(x => type(x) === k.t); s.hands[p] = s.hands[p].filter(x => type(x) !== k.t); s.melds[p].push({ k: 'kong', t: k.t, tiles, open: false }); }
        else { const id = s.hands[p].find(x => type(x) === k.t); s.hands[p] = s.hands[p].filter(x => x !== id); const m = s.melds[p].find(m => m.k === 'pung' && m.t === k.t); m.k = 'kong'; m.tiles.push(id); }
        s.kongs++; log(s, nm(s, p) + ' declares a ' + (k.kind === 'concealed' ? 'concealed ' : '') + 'kong of ' + tname(k.t) + '.'); s.flash = 'Kong!';
        let t = drawBack(s); s.hands[p].push(t); if (isBonus(t)) { t = replaceBonus(s, p); if (t == null) return exhaust(s); }
        sortHand(s.hands[p]); s.drawn = t; s.rinshan = true; s.drew = true; return s;
      }
      if (act.t === 'discard' || act.t === 'riichi') {
        const id = act.id; if (!s.hands[p].includes(id)) throw new Error('Not in hand');
        if (o.forced != null && id !== o.forced) throw new Error('After riichi you must discard the drawn tile');
        if (act.t === 'riichi') { if (!o.riichi.includes(id)) throw new Error('Not tenpai'); s.riichi[p] = true; s.chips[p] -= 1000; s.pot += 1000; log(s, nm(s, p) + ' declares riichi!'); s.flash = 'Riichi!'; }
        s.hands[p] = s.hands[p].filter(x => x !== id); sortHand(s.hands[p]);
        s.discards[p].push(id); s.last = { p, id }; s.drawn = null; s.drew = false;
        log(s, nm(s, p) + ' discards ' + iname(id) + '.');
        return startClaims(s, p, id);
      }
      throw new Error('Illegal');
    }
    if (s.phase === 'claim') {
      const cl = s.claim, entry = cl.q[cl.i]; if (!entry || entry.p !== p) throw new Error('Not asked');
      const opts = claimOptions(s, p, cl.tile, cl.from);
      if (act.t === 'pass') {
        cl.i++;
        if (cl.i >= cl.q.length) { s.claim = null; return drawFor(s, (cl.from + 1) % 4); }
        s.turn = cl.q[cl.i].p; return s;
      }
      const tile = cl.tile, t = type(tile);
      const take = () => { s.discards[cl.from] = s.discards[cl.from].filter(x => x !== tile); s.claim = null; };
      if (act.t === 'ron') { const r = opts.find(x => x.k === 'ron'); if (!r) throw new Error('Cannot win'); take(); return win(s, p, cl.from, r.w, tile); }
      if (act.t === 'pung' || act.t === 'kong') {
        if (!opts.some(x => x.k === act.t)) throw new Error('Cannot ' + act.t);
        const n = act.t === 'pung' ? 2 : 3; const mine = s.hands[p].filter(x => type(x) === t).slice(0, n);
        s.hands[p] = s.hands[p].filter(x => !mine.includes(x)); take();
        s.melds[p].push({ k: act.t, t, tiles: [...mine, tile], open: true, from: cl.from });
        log(s, nm(s, p) + ' calls ' + act.t + ' on ' + tname(t) + '.'); s.flash = act.t === 'pung' ? 'Pung!' : 'Kong!';
        s.turn = p; s.phase = 'discard'; s.drawn = null; s.drew = false; s.rinshan = false;
        if (act.t === 'kong') { s.kongs++; let d = drawBack(s); s.hands[p].push(d); if (isBonus(d)) { d = replaceBonus(s, p); if (d == null) return exhaust(s); } sortHand(s.hands[p]); s.drawn = d; s.drew = true; s.rinshan = true; }
        return s;
      }
      if (act.t === 'chow') {
        if (!opts.some(x => x.k === 'chow' && x.st === act.st)) throw new Error('Cannot chow');
        const mine = [];
        for (const x of [act.st, act.st + 1, act.st + 2]) if (x !== t) { const id = s.hands[p].find(y => type(y) === x && !mine.includes(y)); mine.push(id); }
        s.hands[p] = s.hands[p].filter(x => !mine.includes(x)); take();
        s.melds[p].push({ k: 'chow', t: act.st, tiles: [...mine, tile].sort((a, b) => type(a) - type(b)), open: true, from: cl.from });
        log(s, nm(s, p) + ' calls chow ' + [act.st, act.st + 1, act.st + 2].map(num).join('-') + ' ' + SUITN[suitOf(t)] + '.'); s.flash = 'Chow!';
        s.turn = p; s.phase = 'discard'; s.drawn = null; s.drew = false; s.rinshan = false; return s;
      }
    }
    throw new Error('Illegal action');
  }

  function win(s, p, from, w, tile) {
    if (tile != null) s.hands[p].push(tile);
    sortHand(s.hands[p]);
    const pay = [0, 0, 0, 0];
    if (s.v === 'riichi') {
      const b = w.basic, dealer = s.dealer, up = x => Math.ceil(x / 100) * 100;
      if (from != null) pay[from] = up(b * (p === dealer ? 6 : 4));
      else for (let o = 0; o < 4; o++) if (o !== p) pay[o] = up(b * (p === dealer || o === dealer ? 2 : 1));
    } else if (s.v === 'tw') {
      if (from != null) pay[from] = w.units; else for (let o = 0; o < 4; o++) if (o !== p) pay[o] = w.units;
    } else {
      if (from != null) { for (let o = 0; o < 4; o++) if (o !== p) pay[o] = o === from ? 2 * w.units : w.units; }
      else for (let o = 0; o < 4; o++) if (o !== p) pay[o] = 2 * w.units;
    }
    pay.forEach((v, i) => { s.chips[i] -= v; s.chips[p] += v; });
    if (s.pot) { s.chips[p] += s.pot; }
    const total = pay.reduce((a, b) => a + b, 0);
    s.result = { winner: p, from, w, pay, total, pot: s.pot }; s.pot = 0;
    s.phase = 'over'; s.turn = p;
    log(s, nm(s, p) + (from == null ? ' wins by self-draw' : ' wins on ' + nm(s, from) + "'s discard") + ': ' + w.total + ' ' + VARIANTS[s.v].unit + '.');
    s.flash = from == null ? 'Self-drawn!' : (s.v === 'riichi' ? 'Ron!' : 'Mahjong!');
    return s;
  }

  function nextRound(s) {
    let dealer = s.dealer, rw = s.roundWind;
    const keep = s.result && (s.result.draw ? true : s.result.winner === s.dealer);
    if (!keep) { dealer = (dealer + 1) % 4; if (dealer === 0) rw = (rw + 1) % 4; }
    const ns = newRound(s.players, s.chips, s.round + 1, 0, s.v, dealer, rw); ns.pot = s.pot || 0; return ns;
  }

  // ----- bot -----
  function useful(c, t) {
    let u = (c[t] - 1) * 4;
    if (t >= 27) return u + (c[t] >= 2 ? 2 : 0) - 1;
    const n = num(t), S = suitOf(t);
    const at = k => (k >= 1 && k <= 9) ? c[S * 9 + k - 1] : 0;
    u += (at(n - 1) + at(n + 1)) * 2 + (at(n - 2) + at(n + 2));
    if (n === 1 || n === 9) u -= 0.5;
    return u;
  }
  function botDiscard(s, p) {
    const hand = s.hands[p]; let best = null, bv = -1e9;
    const seen = new Set();
    for (const id of hand) {
      const t = type(id); if (seen.has(t)) continue; seen.add(t);
      const rest = hand.filter(x => x !== id).map(type);
      const w = waitsOf(rest, s.melds[p].length, s.v).length;
      const c = counts(rest);
      let v = w ? 100 + w * 5 : 0;
      v += rest.reduce((a, x) => a + useful(c, x), 0) / 4;
      const value = x => x >= 31 || x === 27 + seatWind(s, p) || x === 27 + s.roundWind;
      if (value(t) && counts(hand.map(type))[t] >= 2) v -= 3;
      v += Math.random() * 0.1;
      if (v > bv) { bv = v; best = id; }
    }
    return best;
  }
  function bot(s, p) {
    if (s.phase === 'discard') {
      const o = selfOptions(s, p);
      if (o.tsumo) return { t: 'tsumo' };
      if (o.forced != null) { if (o.kongs.length) return { t: 'kong', tt: o.kongs[0].t }; return { t: 'discard', id: o.forced }; }
      if (o.kongs.length) return { t: 'kong', tt: o.kongs[0].t };
      const id = botDiscard(s, p);
      if (o.riichi.includes(id)) return { t: 'riichi', id };
      return { t: 'discard', id };
    }
    if (s.phase === 'claim') {
      const cl = s.claim; const opts = claimOptions(s, p, cl.tile, cl.from); const t = type(cl.tile);
      if (opts.some(x => x.k === 'ron')) return { t: 'ron' };
      const value = t >= 31 || t === 27 + seatWind(s, p) || t === 27 + s.roundWind;
      const open = s.melds[p].some(m => m.open);
      if (opts.some(x => x.k === 'kong') && (value || s.v !== 'riichi')) return { t: 'kong' };
      if (opts.some(x => x.k === 'pung') && (value || (s.v !== 'riichi' && (open || Math.random() < 0.6)))) return { t: 'pung' };
      const ch = opts.filter(x => x.k === 'chow');
      if (ch.length && s.v !== 'riichi' && (open || Math.random() < 0.35)) {
        // only chow if it doesn't break a pair we rely on
        return { t: 'chow', st: ch[0].st };
      }
      return { t: 'pass' };
    }
    return null;
  }

  return { VARIANTS, WINDS, DRAG, BONUS, type, isBonus, tname, iname, suitOf, num, seatWind, newRound, nextRound, apply, bot, selfOptions, claimOptions, waits, doraOf };
})();
if (typeof module !== 'undefined') module.exports = MJ;
