# Café league (beta)

Groundwork for the Neighbourhood Card League. Players pick **their café**, check in with a QR at the counter, and earn **Club Points** by visiting and playing there. Points raise a **café level**, and badges mark milestones. Cafés rank monthly in the **Kopitiam Cup** (by the skill rating of their regulars) and on **Most loyal café** (by Club Points from check-ins).

Test page: `/hanpan/league/`. The live site at the root is unchanged.

## Lezeki ecosystem rules (owner decision, 15 Dec 2026)
1. Players see **Club Points**, never "coins".
2. For now, Club Points are only a score. Players can see them and they count in café rankings, but nothing can be bought, redeemed or spent with them. Hanpan has no redeem or spend feature.
3. Later, Club Points become each café's Lezeki points, kept in the customer's Lezeki wallet. They will be issued and spent through Lezeki's till functions, not stored as a balance in Firebase. This needs "Sign in with Lezeki" for players and each café set up as a Lezeki shop.
4. The game side stays in Hanpan: picking your café, QR check-ins as visits, café rankings and the Kopitiam Cup.
5. Lezeki coins are the only coins in the ecosystem. Hanpan creates no other currency.

## How points work today
All points come from activity. Winning, chips and skill rating never give points.

| Activity | Club Points |
| --- | --- |
| Check in at a café (once a day) | 5, or 10 in the café's quiet hours |
| Each round played at the café you checked in to today (2+ people) | 1, up to 10 a day |
| Mission: play 3 rounds at the café | 5 |
| Mission: play 2 different games | 3 |
| Mission: play a round with another regular of this café | 5 |
| 3 / 5 visits in a month | 10 / 20 more |
| A friend who joined with your invite link checks in | 10 |

- Hanpan stores visits and plays, not a balance. Points are counted from them when shown.
- A check-in needs the code on the counter screen. The code changes every 2 minutes and expires after 10.
- Only players signed in with Google can join a café, until "Sign in with Lezeki" exists. A player can change café once every 30 days.

## Café levels and badges
- Each café has its own level, based only on points earned at that café: Level 1 Newcomer (0), 2 Visitor (30), 3 Regular (80), 4 Familiar Face (150), 5 Table Captain (250), 6 House Favourite (400), 7 Café Pillar (600), 8 Kopitiam Legend (850), then 1,150 and 1,500.
- Badges are activity only: First visit, Regular, On a roll, Table regular, Explorer, Quiet-hour hero, Host.
- On reaching a new level, Hanpan writes `levelups/<uid>__<cafe>__<level>` once. Lezeki reads it and issues that café's chosen reward (voucher or stamps) into the player's Lezeki wallet. Hanpan stores no vouchers. See the Lezeki API request for the hand-off.

## Data (Firestore, plain fields so the rules can check them)
| Path | Fields | Who writes |
| --- | --- | --- |
| `admins/<uid>` | any | added by hand in the Firebase console |
| `cafes/<id>` | name, area, staff[uid], qd[weekday 0-6], qf, qt (quiet hours, Malaysia time) | admins |
| `cafecodes/<id>` | code, prev | that café's staff (counter screen) |
| `regulars/<uid>` | home, since, ext, ref | the player; `ext` is reserved for the Lezeki account id; `ref` = who invited them (set once) |
| `visits/<uid>__<day>` | uid, cafe, day, code, at | the player (one per day, day = days since 1970 in UTC+8) |
| `plays/<uid>__<day>` | uid, cafe, day, n (≤10, +1 per write), g[games], mate, at | the player, only after a check-in that day |
| `levelups/<uid>__<cafe>__<level>` | uid, cafe, level, pts, ext, at | the player, once per level; read by Lezeki's backend |
| `stats/<uid>.mo` | {id: 'YYYY-MM', n} ranked rounds this month | the player (used by the Kopitiam Cup) |

## Screens
- The lobby card "Your café" opens a 3-step intro the first time. After that it has four tabs:
    - **Your café:** points, check-in, history.
    - **Café rankings:** Kopitiam Cup and Most loyal café.
    - **Counter:** staff only. It shows the rotating check-in QR.
    - **Manage cafés:** admins only.
- QR link: `?ci=<cafe>.<code>` checks the player in. Invite link: `?ref=<uid>`.

## For Lezeki later
- `window.HP_LEAGUE.summary()` returns `{home, ext, points, cafes, levels, items[]}` for the signed-in player. This is a score, not a balance.
- Link a player by writing `regulars/<uid>.ext` from a trusted backend. The game cannot change it.
- When Lezeki issues points at the till, Hanpan should read them from Lezeki and stop counting its own.

## Setup
1. Paste `src/firestore.rules` into Firebase console > Firestore > Rules.
2. Create `admins/<your uid>` (any field) in Firestore. Your uid is shown on the Manage cafés tab, or in Authentication.
3. On the test page, go to Manage cafés > Add café, then Add staff by @username.

## Build
`python3 src/build_site.py league` builds the page. `fb.js` is `src/adapter.js` bundled with firebase 13.4.0 using esbuild.
