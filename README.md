# Hanpan

Card and tile games to play with friends: Go-Stop, Big Two, Mahjong (Hong Kong, Malaysian, Taiwanese, Riichi), Tile Rummy and Chinese Poker. Play online in rooms with a 4-letter code, or practise against the computer.

Live site: https://derricklimcl.github.io/hanpan/

- `index.html`, `fb.js`, `config.js`: the site served by GitHub Pages.
- `src/`: game engines and views. `index.html` is built from `src/ui.html` by filling its `/*...*/` placeholders with the matching source files.
- `python3 src/build_site.py [beta|.]` rebuilds `index.html` (default into `beta/`), and copies `src/sw.js` and `src/manifest.json`.
- `src/pwa.js`: phone-app bits: install button, service worker for offline play vs the computer, turn / join / friend-request alerts.
- `src/adapter.js`: connects the app to Firebase (anonymous sign-in + Firestore), bundled into `fb.js` with esbuild.
- `src/firestore.rules`: security rules to publish in the Firebase console.
- `admin/`: admin dashboard (sign-ups, active players, season points) at https://derricklimcl.github.io/hanpan/admin/. Only the account id named in `isAdmin()` in the rules can read player records; the page fills in your id and shows the rules to publish the first time you sign in.
- `auth/lezeki/` + `worker/`: Sign in with Lezeki. The page is the one return address registered with Lezeki; `worker/lezeki.js` is the Cloudflare Worker that turns a Lezeki sign-in into a Firebase sign-in (setup steps in `worker/README.md`). The button shows on pages whose `config.js` has `HP_LEZEKI.clientId` and `.worker`.
