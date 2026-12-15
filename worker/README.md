# Sign in with Lezeki: sign-in worker

`lezeki.js` is a small Cloudflare Worker (free plan). It turns a Lezeki sign-in into a Firebase sign-in,
so no secret ever sits in the web page and Firebase stays on the free Spark plan.

How sign-in works:
1. The player taps **Sign in with Lezeki**. The page makes a PKCE verifier + nonce and goes to Lezeki
   (`openid profile phone`, authorization code flow, no client secret).
2. Lezeki returns to `https://derricklimcl.github.io/hanpan/auth/lezeki/`, the one return address for every
   Hanpan page. That page saves the code and goes back to the page the player started on (main site, `/beta/`, `/league/` …).
3. The page posts the code to this worker. The worker swaps it at Lezeki, checks the ID token
   (signature, issuer, audience, expiry, nonce) and returns a Firebase custom token with the claim `lz` = the
   player's Lezeki customer id for Hanpan.
4. The first time, the Lezeki id is attached to the account already on the device, so a guest or Google player
   keeps their profile, friends and ratings. The link is stored in Firestore `lezeki/<customer id>` → `{ uid }`,
   which only the worker can read or write. Signing in on another device later opens that same account.

Hanpan keeps only the customer id (and the display name). Phone numbers and wallet details are not stored.
Hanpan has no coins or points of its own.

## One-time setup (about 10 minutes)

1. **Firebase key.** Firebase console → Project settings → Service accounts → *Generate new private key*.
   A JSON file downloads. Keep it private and don't put it in GitHub.
2. **Cloudflare.** Create a free account at dash.cloudflare.com → Workers & Pages → Create → *Hello World* worker,
   name it `hanpan-lezeki`, Deploy, then *Edit code*, replace everything with `lezeki.js` and Deploy.
3. **Settings** (Worker → Settings → Variables and Secrets):
   - `LEZEKI_ISSUER` = `https://lezeki-wallet.vercel.app`
   - `LEZEKI_CLIENT_ID` = Hanpan's client id from Lezeki
   - `REDIRECT_URI` = `https://derricklimcl.github.io/hanpan/auth/lezeki/`
   - `ALLOWED_ORIGINS` = `https://derricklimcl.github.io`
   - `FIREBASE_PROJECT_ID` = `hanpan-85009`
   - `FIREBASE_SERVICE_ACCOUNT` as type **Secret**: paste the whole JSON file from step 1.
4. Put the worker address (e.g. `https://hanpan-lezeki.<name>.workers.dev`) and the client id in `config.js`
   (`window.HP_LEZEKI`) of each page that should show the button. The button stays hidden until both are filled.
5. Publish `src/firestore.rules` (adds the locked `lezeki/` collection and the `l` flag on `members`).

With the command line instead: `npx wrangler deploy` in this folder (fill `LEZEKI_CLIENT_ID` in `wrangler.toml`), then
`npx wrangler secret put FIREBASE_SERVICE_ACCOUNT`.

Never set the test-only variables (`EMULATOR`, `FIRESTORE_URL`, `LEZEKI_TOKEN_URL`, `LEZEKI_JWKS_URL`) on the real worker.

## Later: café level-ups to Lezeki
Once Lezeki's level-up endpoint exists, this worker will also send each new café level-up to Lezeki as a signed
request (the `levelups` records stay as they are). Not built yet.
