# Café league (beta)

Groundwork for the Neighbourhood Card League. Players pick **their café** and check in with a QR at the counter. Each check-in earns **Club Points**. Cafés rank monthly in the **Kopitiam Cup** (by the skill rating of their regulars) and on **Most loyal café** (by Club Points from check-ins).

Test page: `/hanpan/league/`. The live site at the root is unchanged.

## Lezeki ecosystem rules (owner decision, 15 Dec 2026)
1. Players see **Club Points**, never "coins".
2. For now, Club Points are only a score. Players can see them and they count in café rankings, but nothing can be bought, redeemed or spent with them. Hanpan has no redeem or spend feature.
3. Later, Club Points become each café's Lezeki points, kept in the customer's Lezeki wallet. They will be issued and spent through Lezeki's till functions, not stored as a balance in Firebase. This needs "Sign in with Lezeki" for players and each café set up as a Lezeki shop.
4. The game side stays in Hanpan: picking your café, QR check-ins as visits, café rankings and the Kopitiam Cup.
5. Lezeki coins are the only coins in the ecosystem. Hanpan creates no other currency.

## How points work today
- A check-in gives 5 Club Points, or 10 during the café's quiet hours. A player can check in once a day.
- Game results and chips never give points.
- Hanpan stores visits, not a balance. Points are counted from visits when shown.
- A check-in needs the code on the counter screen. The code changes every 2 minutes and expires after 10.
- Only players signed in with Google can join a café, until "Sign in with Lezeki" exists. A player can change café once every 30 days.

## Data (Firestore, plain fields so the rules can check them)
| Path | Fields | Who writes |
| --- | --- | --- |
| `admins/<uid>` | any | added by hand in the Firebase console |
| `cafes/<id>` | name, area, staff[uid], qd[weekday 0-6], qf, qt (quiet hours, Malaysia time) | admins |
| `cafecodes/<id>` | code, prev | that café's staff (counter screen) |
| `members/<uid>` | home, since, ext | the player; `ext` is reserved for the Lezeki account id |
| `visits/<uid>__<day>` | uid, cafe, day, code, at | the player (one per day, day = days since 1970 in UTC+8) |
| `stats/<uid>.mo` | {id: 'YYYY-MM', n} ranked rounds this month | the player (used by the Kopitiam Cup) |

## Screens
- The lobby card "Your café" opens a 3-step intro the first time. After that it has four tabs:
    - **Your café:** points, check-in, history.
    - **Café rankings:** Kopitiam Cup and Most loyal café.
    - **Counter:** staff only. It shows the rotating check-in QR.
    - **Manage cafés:** admins only.
- QR link: `?ci=<cafe>.<code>` checks the player in.

## For Lezeki later
- `window.HP_LEAGUE.summary()` returns `{home, ext, points, items[]}` for the signed-in player. This is a score, not a balance.
- Link a player by writing `members/<uid>.ext` from a trusted backend. The game cannot change it.
- When Lezeki issues points at the till, Hanpan should read them from Lezeki and stop counting its own.

## Setup
1. Paste `src/firestore.rules` into Firebase console > Firestore > Rules.
2. Create `admins/<your uid>` (any field) in Firestore. Your uid is shown on the Manage cafés tab, or in Authentication.
3. On the test page, go to Manage cafés > Add café, then Add staff by @username.

## Build
`python3 src/build_site.py league` builds the page. `fb.js` is `src/adapter.js` bundled with firebase 13.4.0 using esbuild.
