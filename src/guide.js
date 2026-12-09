// ===== Visual "How to play" guides =====
const gC = id => `<div class="card">${cardSVG(id)}</div>`;            // hwatu
const gP = id => `<div class="card pc">${pcardSVG(id)}</div>`;         // playing card
const gPid = (r, s) => B2.RANKS.indexOf(r)*4 + '♦♣♥♠'.indexOf(s);
const gPs = str => str.split(' ').map(x=>gP(gPid(x.slice(0,-1), x.slice(-1)))).join('');
const gT = t => `<span class="tile">${tileSVG(t < 34 ? t*4 : 136 + (t-34))}</span>`; // mahjong tile by type
const gTs = ts => ts.map(gT).join('');
const gR = (c, n) => rkTile(c*13 + n - 1);                              // rummy tile: colour 0-3, number 1-13
const gJ = () => rkTile(104);
const gBack = () => `<div class="card">${BACK}</div>`;
const gGrp = (inner, lab, cls='') => `<figure class="gg ${cls}"><div class="gcards">${inner}</div>${lab?`<figcaption>${lab}</figcaption>`:''}</figure>`;
const gA = (t='→') => `<span class="garrow">${t}</span>`;
const gOk = t => `<span class="gbadge ok">${t}</span>`, gNo = t => `<span class="gbadge no">${t}</span>`;
const gBtn = t => `<span class="gbtn">${t}</span>`;

const GUIDES = {
  gostop: { name:'Go-Stop', slides:[
    { h:'Four kinds of cards', p:'48 cards, 12 months with 4 cards each. You score by collecting these kinds.',
      v:()=>gGrp(gC(0),'광 Bright')+gGrp(gC(16),'열 Animal')+gGrp(gC(1),'띠 Ribbon')+gGrp(gC(2),'피 Junk')+gGrp(gC(41),'Double junk ×2') },
    { h:'Match the month', p:'Play a card from your hand. If a card of the same month is on the table, you capture both.',
      v:()=>gGrp(gC(9),'Your card (March)')+gA('+')+gGrp(gC(8),'On the table (March)')+gA('=')+gGrp(gC(9)+gC(8),'Captured!','win') },
    { h:'Then flip the pile', p:'After you play, the top card of the draw pile is flipped and matched the same way. No match? It stays on the table.',
      v:()=>gGrp(gBack(),'Draw pile')+gA('flip')+gGrp(gC(28),'August bright')+gA('+')+gGrp(gC(30),'Table')+gA('=')+gGrp(gC(28)+gC(30),'Captured!','win') },
    { h:'Make scoring sets', p:'3 brights = 3 points. 10 junk = 1 point (+1 each extra). 5 ribbons or 5 animals = 1 point. Special sets earn bonuses.',
      v:()=>gGrp(gC(0)+gC(8)+gC(28),'3 brights = 3')+gGrp(gC(1)+gC(5)+gC(9),'3 red poem ribbons = +3')+gGrp(gC(4)+gC(12)+gC(29),'3 birds = +5') },
    { h:'Go or Stop?', p:'Reach 3 points (7 with two players) and choose. Stop collects now. Go adds a point and keeps playing, but if someone else wins, you pay for everyone.',
      v:()=>`<div class="gstack">${gBtn('Go +1')}${gBtn('Stop and collect')}</div><div class="gnote">3rd Go doubles your score</div>` },
  ]},
  big2: { name:'Big Two', slides:[
    { h:'Card order', p:'3 is the lowest and 2 is the highest. For equal numbers, suits rank ♦ < ♣ < ♥ < ♠.',
      v:()=>gGrp(gPs('3♦ 7♣ J♥ A♠ 2♠'),'Low → High')+gGrp(gPs('9♦ 9♣ 9♥ 9♠'),'♦ < ♣ < ♥ < ♠') },
    { h:'3♦ starts', p:'Everyone gets 13 cards. Whoever holds the 3♦ leads first, and that first play must include it.',
      v:()=>gGrp(gPs('3♦'),'Lead with the 3♦','win')+gGrp(gPs('3♦ 3♠'),'or a pair with it') },
    { h:'Beat the last play', p:'Play the same number of cards, but higher. A single beats a single, a pair beats a pair.',
      v:()=>gGrp(gPs('7♣ 7♥'),'On the table')+gA('beaten by')+gGrp(gPs('9♦ 9♠'),'Your pair','win') },
    { h:'Five-card hands', p:'Straight < Flush < Full house < Four of a kind + 1 < Straight flush.',
      v:()=>gGrp(gPs('5♦ 6♣ 7♥ 8♠ 9♦'),'Straight')+gGrp(gPs('3♥ 8♥ 10♥ Q♥ K♥'),'Flush')+gGrp(gPs('J♦ J♣ J♠ 4♥ 4♠'),'Full house') },
    { h:'Pass, then lead again', p:'Can’t or don’t want to beat it? Pass. When everyone else passes, the last player to play leads anything.',
      v:()=>`<div class="gstack">${gBtn('Pass')}</div>${gA()}${gGrp(gPs('K♠'),'New lead: anything')}` },
    { h:'Empty your hand to win', p:'First player out wins. The others pay 1 chip per card left, ×2 with 10 or more, ×3 if they never played.',
      v:()=>gGrp('','You: 0 cards','win')+gGrp(gBack()+gBack()+gBack(),'3 left = pays 3')+gGrp(gBack()+gBack()+gBack()+gBack()+gBack()+gBack(),'10+ left = pays ×2') },
  ]},
  mahjong: { name:'Mahjong', slides:[
    { h:'Goal: 4 sets and a pair', p:'A winning hand is 14 tiles: four sets (runs or three of a kind) plus one pair. Taiwanese style uses 5 sets and a pair.',
      v:()=>gGrp(gTs([9,10,11]),'Run')+gGrp(gTs([27,27,27]),'Three of a kind')+gGrp(gTs([24,25,26]),'Run')+gGrp(gTs([33,33,33]),'Three of a kind')+gGrp(gTs([4,4]),'Pair') },
    { h:'The tiles', p:'Three suits numbered 1–9 (characters, dots, bamboo), plus winds and dragons. Flowers are bonus tiles: set them aside and draw again.',
      v:()=>gGrp(gTs([0,4,8]),'Characters')+gGrp(gTs([9,13,17]),'Dots')+gGrp(gTs([18,22,26]),'Bamboo')+gGrp(gTs([27,28,29,30]),'Winds')+gGrp(gTs([31,32,33]),'Dragons')+gGrp(gTs([34,38]),'Flowers') },
    { h:'Draw one, discard one', p:'On your turn draw a tile from the wall, then discard one face up in front of you. Everyone can see the discards.',
      v:()=>`<span class="tile">${TBACK}</span>`+gA('draw')+gGrp(gTs([3,4,5,12,12]),'Your hand')+gA('discard')+gGrp(gTs([30]),'Your pond') },
    { h:'Claim a discard', p:'Pung: take any discard to make three of a kind. Chow: take the discard from the player on your left to finish a run. Kong: four of a kind.',
      v:()=>gGrp(gTs([32]),'Discarded')+gA('+')+gGrp(gTs([32,32]),'In your hand')+gA('=')+gGrp(gTs([32,32,32]),'Pung!','win')+gGrp(gTs([14,15,16]),'Chow (from your left)') },
    { h:'Declare a win', p:'Complete the hand by drawing or by claiming any discard, and tap Win. Points depend on the style: faan (HK), tai (Malaysian, Taiwanese) or han (Riichi).',
      v:()=>gGrp(gTs([0,1,2,12,13,14,22,22,22,31,31,31,28]),'Waiting…')+gA('+')+gGrp(gTs([28]),'South wind','win')+gA('=')+`<div class="gstack">${gBtn('Mahjong!')}</div>` },
  ]},
  rummy: { name:'Tile Rummy', slides:[
    { h:'Empty your rack', p:'Each player starts with 14 tiles. The first to play every tile from their rack wins.',
      v:()=>`<div class="fanrack grack">${[gR(0,3),gR(1,7),gR(2,7),gR(3,11),gR(0,12),gJ()].join('')}</div>` },
    { h:'Runs and groups', p:'A run is 3+ tiles of one colour in a row. A group is 3 or 4 tiles of the same number in different colours.',
      v:()=>gGrp(gR(0,4)+gR(0,5)+gR(0,6),'Run','win')+gGrp(gR(1,9)+gR(2,9)+gR(3,9),'Group','win')+gGrp(gR(0,4)+gR(1,5)+gR(0,6),'Not valid: mixed colours','bad') },
    { h:'First meld: 30 points', p:'Your first play must add up to at least 30 points using only tiles from your rack.',
      v:()=>gGrp(gR(3,10)+gR(3,11)+gR(3,12),'10 + 11 + 12 = 33 ✓','win')+gGrp(gR(1,2)+gR(1,3)+gR(1,4),'2 + 3 + 4 = 9 ✗','bad') },
    { h:'Rearrange the table', p:'After your first meld you can add to, split or borrow from sets on the table, as long as every set is valid when you finish.',
      v:()=>gGrp(gR(2,5)+gR(2,6)+gR(2,7)+gR(2,8),'Table run')+gA('+ your')+gGrp(gR(2,9),'')+gA('=')+gGrp(gR(2,5)+gR(2,6)+gR(2,7)+gR(2,8)+gR(2,9),'Longer run','win') },
    { h:'Jokers and drawing', p:'A joker stands in for any tile. If you can’t or don’t want to play, draw a tile and your turn ends.',
      v:()=>gGrp(gR(0,8)+gJ()+gR(0,10),'Joker = Red 9','win')+gA('or')+`<div class="gstack">${gBtn('Draw a tile')}</div>` },
  ]},
  cpoker: { name:'Chinese Poker', slides:[
    { h:'Split 13 cards into 3 hands', p:'Front gets 3 cards, Middle 5 and Back 5. Everyone arranges at the same time.',
      v:()=>`<div class="gcol">${gGrp(gPs('Q♦ Q♣ 4♠'),'Front · 3 cards')}${gGrp(gPs('8♣ 8♥ 5♦ 5♠ K♣'),'Middle · 5 cards')}${gGrp(gPs('3♥ 7♥ 9♥ J♥ A♥'),'Back · 5 cards')}</div>` },
    { h:'Strongest at the back', p:'Back must beat or tie Middle, and Middle must beat or tie Front. Otherwise the hand is a foul.',
      v:()=>gGrp(gPs('Q♦ Q♣ 4♠'),'Pair')+gA('<')+gGrp(gPs('8♣ 8♥ 5♦ 5♠ K♣'),'Two pair')+gA('<')+gGrp(gPs('3♥ 7♥ 9♥ J♥ A♥'),'Flush')+gOk('OK') },
    { h:'Compare row by row', p:'Against each player: 1 point for each row you win. Win all three rows (a scoop) for 3 more.',
      v:()=>`<div class="gtable"><div>Front ${gOk('+1')}</div><div>Middle ${gOk('+1')}</div><div>Back ${gOk('+1')}</div><div><b>Scoop +3 = 6</b></div></div>` },
    { h:'Bonuses', p:'Extra points when the row wins: three of a kind in front +3; full house in the middle +2, four of a kind +8; four of a kind at the back +4, straight flush +5.',
      v:()=>gGrp(gPs('7♦ 7♣ 7♠'),'Front trips +3','win')+gGrp(gPs('10♦ 10♠ 10♥ 6♣ 6♦'),'Middle full house +2','win') },
    { h:'Tap to place, or Auto arrange', p:'Tap cards, then tap a row to place them. Tap a placed card to send it back. Stuck? Auto arrange sets a good split for you.',
      v:()=>`<div class="gstack">${gBtn('Auto arrange')}${gBtn('Lock in hands')}</div>` },
  ]},
};
st.guide = null;
function guideOpen(g){ st.guide = { g: GUIDES[g] ? g : 'gostop', i: 0 }; guideRender(); }
function guideRender(){
  dockInit(); let el = $('#guide');
  if (!st.guide){ if (el) el.remove(); return; }
  if (!el){ el = document.createElement('div'); el.id = 'guide'; el.className = 'modal'; document.body.appendChild(el);
    el.addEventListener('click', e=>{ const t = e.target.closest('[data-gnav]'); if (e.target === el) { st.guide = null; return guideRender(); } if (!t) return; const k = t.dataset.gnav;
      if (k === 'x') st.guide = null; else if (k === 'n') st.guide.i++; else if (k === 'p') st.guide.i--; else if (k.startsWith('g:')) st.guide = { g: k.slice(2), i: 0 }; else st.guide.i = +k; guideRender(); });
    document.addEventListener('keydown', guideKey); }
  const G = GUIDES[st.guide.g]; const n = G.slides.length; st.guide.i = Math.max(0, Math.min(n-1, st.guide.i)); const S = G.slides[st.guide.i];
  el.innerHTML = `<div class="panel gpanel" role="dialog" aria-modal="true" aria-label="How to play ${G.name}">
    <div class="ghead"><div class="row gtabs">${Object.entries(GUIDES).map(([k,v])=>`<button class="btn small" data-gnav="g:${k}" aria-pressed="${k===st.guide.g}">${v.name}</button>`).join('')}</div><button class="btn small" data-gnav="x" aria-label="Close">✕</button></div>
    <div class="gpic ${st.guide.g}">${S.v()}</div>
    <h2 class="gh">${st.guide.i+1}. ${S.h}</h2><p class="gp">${S.p}</p>
    <div class="gnav"><button class="btn" data-gnav="p" ${st.guide.i?'':'disabled'}>Back</button>
      <div class="gdots">${G.slides.map((_,i)=>`<button class="gdot" data-gnav="${i}" aria-label="Step ${i+1}" aria-pressed="${i===st.guide.i}"></button>`).join('')}</div>
      ${st.guide.i < n-1 ? '<button class="btn pri" data-gnav="n">Next</button>' : '<button class="btn pri" data-gnav="x">Got it</button>'}</div>
  </div>`;
}
function guideKey(e){ if (!st.guide) return; if (e.key==='Escape'){ st.guide=null; guideRender(); } else if (e.key==='ArrowRight'){ st.guide.i++; guideRender(); } else if (e.key==='ArrowLeft'){ st.guide.i--; guideRender(); } }
const guideGame = () => st.view==='game' ? (gs()?.game || st.game) : st.view==='wait' ? (st.room?.game || st.game) : st.game;
