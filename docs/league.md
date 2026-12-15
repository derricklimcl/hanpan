# Café league (beta)

Groundwork for the Neighbourhood Card League: players pick **their café**, check in with a QR at the counter, and earn **Club Coins** from visiting and spending. Cafés rank in the monthly **Kopitiam Cup** by the skill rating of their regulars.

Test page: `/hanpan/league/` (the live site at the root is unchanged).

## Rules the code keeps
- Coins come only from check-ins (5, or 10 in the café's quiet hours) and bills recorded by staff (10 for RM10 or more). Game results and chips never give coins.
- Coins cannot be bought, cashed out or sent to another player. Nothing in Hanpan sells anything.
- Staff cannot record a bill for themselves. Check-ins need the code currently on the counter screen (it changes every 2 minutes and expires after 10).
- Only Google-signed-in players can join a café (a stand-in for loyalty-app members until that app exists). A player can change café once every 30 days.

## Data (Firestore, plain fields so the rules can check them)
| Path | Fields | Who writes |
| --- | --- | --- |
| `admins/<uid>` | any | added by hand in the Firebase console |
| `cafes/<id>` | name, area, staff[uid], qd[weekday 0-6], qf, qt (quiet hours, Malaysia time) | admins |
| `cafecodes/<id>` | code, prev | that café's staff (counter screen) |
| `members/<uid>` | home, since, ext | the player; `ext` is reserved for the loyalty-app member id |
| `visits/<uid>__<day>` | uid, cafe, day, code, at | the player (one per day, day = days since 1970 in UTC+8) |
| `spends/<id>` | uid, cafe, amt (RM), by, at | café staff |
| `stats/<uid>.mo` | {id: 'YYYY-MM', n} ranked rounds this month | the player (used by the Kopitiam Cup) |

## Screens
- Lobby card "Your café" → 3-step intro the first time → Your café (coins, check-in, member QR, history), Café rankings, Counter (staff), Manage cafés (admins).
- QR links: `?ci=<cafe>.<code>` checks in; `?pay=<uid>` opens the counter's bill form for that member.

## For the loyalty app later
- `window.HP_LEAGUE.summary()` returns `{home, ext, coins, items[]}` for the signed-in player.
- Link a member by writing `members/<uid>.ext` from a trusted backend (the game cannot change it).
- Spending coins (perks, themes, league nights) is not built yet.

## Setup
1. Paste `src/firestore.rules` into Firebase console > Firestore > Rules.
2. Create `admins/<your uid>` (any field) in Firestore. Your uid is shown on the Manage cafés tab, or in Authentication.
3. On the test page: Manage cafés > Add café, then Add staff by @username.

## Build
`python3 src/build_site.py league` builds the page; `fb.js` is `src/adapter.js` bundled with firebase 13.4.0 via esbuild.
