// Hanpan sign-in worker: turns a "Sign in with Lezeki" result into a Firebase sign-in.
// Runs on Cloudflare Workers (free plan). One file, no dependencies.
//
// The page sends:  POST /exchange  { code, verifier, nonce, link? }
//   code + verifier : from Lezeki's authorization-code + PKCE flow (Hanpan is a public client, no secret)
//   nonce           : the nonce the page put in the authorize request
//   link            : optional Firebase ID token of the player already on this device, so a guest keeps
//                     their profile and stats when they first sign in with Lezeki
// The worker:
//   1. swaps the code for tokens at Lezeki's token endpoint and checks the ID token (signature, issuer,
//      audience, expiry, nonce)
//   2. finds the Hanpan account for this Lezeki customer ID in Firestore lezeki/<id> (server-only docs),
//      or links it to the current player, or makes a new account id
//   3. returns a Firebase custom token for that account, with the claim lz = Lezeki customer ID
// Hanpan keeps only the per-app customer ID. Phone numbers and wallet details are never stored or returned.
//
// Settings (Cloudflare dashboard > Worker > Settings > Variables):
//   LEZEKI_ISSUER        https://lezeki-wallet.vercel.app
//   LEZEKI_CLIENT_ID     Hanpan's client id from Lezeki
//   REDIRECT_URI         https://derricklimcl.github.io/hanpan/auth/lezeki/
//   ALLOWED_ORIGINS      https://derricklimcl.github.io
//   FIREBASE_PROJECT_ID  hanpan-85009
//   FIREBASE_SERVICE_ACCOUNT  (encrypted secret) the whole JSON key file from Firebase > Project settings > Service accounts
// Test-only settings (never set these on the real worker):
//   EMULATOR=1, FIRESTORE_URL, LEZEKI_TOKEN_URL, LEZEKI_JWKS_URL
//
// Later (not built yet): once Lezeki's level-up endpoint exists, this worker will also send each new
// café level-up to Lezeki as a signed request. Hanpan never creates coins or points of its own.

const enc = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64uStr = s => b64u(enc.encode(s));
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const jparse = s => JSON.parse(new TextDecoder().decode(unb64u(s)));

class Fail extends Error { constructor(code, status = 400) { super(code); this.code = code; this.status = status; } }

function cors(env, origin) {
  const ok = String(env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const h = { 'Vary': 'Origin', 'Content-Type': 'application/json' };
  if (origin && ok.includes(origin)) Object.assign(h, { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' });
  return { h, allowed: !!h['Access-Control-Allow-Origin'] };
}

// ----- JWT helpers -----
const keyCache = new Map();
async function jwks(url) {
  const c = keyCache.get(url);
  if (c && c.exp > Date.now()) return c.keys;
  const r = await fetch(url, { headers: { accept: 'application/json' } });
  if (!r.ok) throw new Fail('jwks_unavailable', 502);
  const keys = (await r.json()).keys || [];
  keyCache.set(url, { keys, exp: Date.now() + 3600e3 });
  return keys;
}
async function verifyRS256(jwt, jwk) {
  const [h, p, s] = jwt.split('.');
  const key = await crypto.subtle.importKey('jwk', { ...jwk, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  return crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, unb64u(s), enc.encode(h + '.' + p));
}
function checkTimes(c, now) {
  if (typeof c.exp !== 'number' || c.exp < now - 60) throw new Fail('token_expired', 401);
  if (typeof c.iat === 'number' && c.iat > now + 300) throw new Fail('token_from_future', 401);
}

async function verifyLezekiIdToken(env, idToken, nonce) {
  const parts = String(idToken || '').split('.');
  if (parts.length !== 3) throw new Fail('bad_id_token', 401);
  const head = jparse(parts[0]), c = jparse(parts[1]);
  if (head.alg !== 'RS256') throw new Fail('bad_id_token_alg', 401);
  const issuer = env.LEZEKI_ISSUER.replace(/\/$/, '');
  const keys = await jwks(env.LEZEKI_JWKS_URL || issuer + '/oidc/jwks');
  const jwk = keys.find(k => k.kid === head.kid && k.kty === 'RSA') || (!head.kid && keys.find(k => k.kty === 'RSA'));
  if (!jwk || !(await verifyRS256(idToken, jwk))) throw new Fail('bad_id_token_signature', 401);
  const now = Math.floor(Date.now() / 1000);
  if (String(c.iss).replace(/\/$/, '') !== issuer) throw new Fail('bad_id_token_issuer', 401);
  const aud = Array.isArray(c.aud) ? c.aud : [c.aud];
  if (!aud.includes(env.LEZEKI_CLIENT_ID)) throw new Fail('bad_id_token_audience', 401);
  if (aud.length > 1 && c.azp && c.azp !== env.LEZEKI_CLIENT_ID) throw new Fail('bad_id_token_azp', 401);
  checkTimes(c, now);
  if (!nonce || c.nonce !== nonce) throw new Fail('bad_nonce', 401);
  if (typeof c.sub !== 'string' || !c.sub || c.sub.length > 255) throw new Fail('bad_subject', 401);
  return c;
}

// Firebase ID token of the player already on the device (only used to keep their account when linking)
async function verifyFirebaseIdToken(env, t) {
  const parts = String(t || '').split('.');
  if (parts.length !== 3) return null;
  try {
    const head = jparse(parts[0]), c = jparse(parts[1]);
    if (env.EMULATOR !== '1') {
      if (head.alg !== 'RS256') return null;
      const keys = await jwks('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
      const jwk = keys.find(k => k.kid === head.kid);
      if (!jwk || !(await verifyRS256(t, jwk))) return null;
    }
    const now = Math.floor(Date.now() / 1000);
    if (c.aud !== env.FIREBASE_PROJECT_ID || c.iss !== 'https://securetoken.google.com/' + env.FIREBASE_PROJECT_ID) return null;
    checkTimes(c, now);
    if (typeof c.sub !== 'string' || !c.sub) return null;
    return c;
  } catch (e) { return null; }
}

// ----- service account: custom tokens + Firestore access -----
let saKey = null;
function serviceAccount(env) {
  let sa; try { sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT || ''); } catch (e) { throw new Fail('worker_not_configured', 500); }
  if (!sa.client_email || !sa.private_key) throw new Fail('worker_not_configured', 500);
  return sa;
}
async function signingKey(sa) {
  if (saKey && saKey.email === sa.client_email) return saKey.key;
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const key = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(pem), c => c.charCodeAt(0)), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  saKey = { email: sa.client_email, key };
  return key;
}
async function signJwt(sa, claims) {
  const head = b64uStr(JSON.stringify({ alg: 'RS256', typ: 'JWT' })), body = b64uStr(JSON.stringify(claims));
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', await signingKey(sa), enc.encode(head + '.' + body));
  return head + '.' + body + '.' + b64u(sig);
}
async function customToken(sa, uid, claims) {
  const now = Math.floor(Date.now() / 1000);
  return signJwt(sa, { iss: sa.client_email, sub: sa.client_email, aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit', iat: now, exp: now + 3600, uid, claims });
}
let access = null;
async function accessToken(env, sa) {
  if (env.EMULATOR === '1') return 'owner';
  if (access && access.exp > Date.now() + 60e3) return access.token;
  const now = Math.floor(Date.now() / 1000);
  const assertion = await signJwt(sa, { iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }) });
  if (!r.ok) throw new Fail('google_auth_failed', 502);
  const j = await r.json();
  access = { token: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
  return access.token;
}
function docUrl(env, path) {
  const base = (env.FIRESTORE_URL || 'https://firestore.googleapis.com').replace(/\/$/, '');
  return `${base}/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/${path}`;
}
// lezeki/<customer id> -> { uid }   (rules deny all browser access to this collection)
const lzPath = sub => 'lezeki/' + encodeURIComponent(sub);
async function findLink(env, sa, sub) {
  const r = await fetch(docUrl(env, lzPath(sub)), { headers: { authorization: 'Bearer ' + await accessToken(env, sa) } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Fail('firestore_read_failed', 502);
  const f = (await r.json()).fields || {};
  return f.uid && f.uid.stringValue || null;
}
async function saveLink(env, sa, sub, uid) {
  // only create: if two sign-ins race, the first one wins and the second reads it back
  const r = await fetch(docUrl(env, lzPath(sub)) + '?currentDocument.exists=false', { method: 'PATCH',
    headers: { authorization: 'Bearer ' + await accessToken(env, sa), 'content-type': 'application/json' },
    body: JSON.stringify({ fields: { uid: { stringValue: uid }, at: { integerValue: String(Date.now()) } } }) });
  if (r.ok) return uid;
  const again = await findLink(env, sa, sub);
  if (again) return again;
  throw new Fail('firestore_write_failed', 502);
}
async function newUid(sub) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode('lezeki:' + sub)));
  return 'lz' + b64u(h).replace(/[-_]/g, '').slice(0, 26);
}

// ----- the exchange -----
async function exchange(env, body) {
  const { code, verifier, nonce, link } = body || {};
  if (typeof code !== 'string' || !code || code.length > 2048) throw new Fail('missing_code');
  if (typeof verifier !== 'string' || !/^[A-Za-z0-9\-._~]{43,128}$/.test(verifier)) throw new Fail('bad_verifier');
  const sa = serviceAccount(env);
  const issuer = env.LEZEKI_ISSUER.replace(/\/$/, '');
  const r = await fetch(env.LEZEKI_TOKEN_URL || issuer + '/oidc/token', { method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: env.REDIRECT_URI, client_id: env.LEZEKI_CLIENT_ID, code_verifier: verifier }) });
  const tok = await r.json().catch(() => ({}));
  if (!r.ok || !tok.id_token) throw new Fail(tok.error === 'invalid_grant' ? 'code_expired' : 'lezeki_token_failed', 401);
  const c = await verifyLezekiIdToken(env, tok.id_token, nonce);
  const sub = c.sub;

  let uid = await findLink(env, sa, sub), switched = false;
  const current = link ? await verifyFirebaseIdToken(env, link) : null;
  if (!uid) {
    // first Lezeki sign-in: keep the player's current account unless it already belongs to another Lezeki member
    uid = current && !current.lz ? current.sub : await newUid(sub);
    uid = await saveLink(env, sa, sub, uid);
  }
  if (current && current.sub !== uid) switched = true; // this Lezeki member already plays on another account
  const token = await customToken(sa, uid, { lz: sub });
  return { token, name: typeof c.name === 'string' ? c.name.slice(0, 80) : '', switched };
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const { h, allowed } = cors(env, req.headers.get('Origin'));
    if (req.method === 'OPTIONS') return new Response(null, { status: allowed ? 204 : 403, headers: h });
    if (url.pathname === '/' && req.method === 'GET') return new Response(JSON.stringify({ ok: true, service: 'hanpan-lezeki' }), { headers: h });
    if (url.pathname !== '/exchange' || req.method !== 'POST') return new Response(JSON.stringify({ error: 'not_found' }), { status: 404, headers: h });
    if (!allowed) return new Response(JSON.stringify({ error: 'origin_not_allowed' }), { status: 403, headers: h });
    try {
      for (const k of ['LEZEKI_ISSUER', 'LEZEKI_CLIENT_ID', 'REDIRECT_URI', 'FIREBASE_PROJECT_ID']) if (!env[k]) throw new Fail('worker_not_configured', 500);
      const out = await exchange(env, await req.json().catch(() => null));
      return new Response(JSON.stringify(out), { headers: { ...h, 'Cache-Control': 'no-store' } });
    } catch (e) {
      const code = e instanceof Fail ? e.code : 'server_error';
      if (!(e instanceof Fail)) console.error(e);
      return new Response(JSON.stringify({ error: code }), { status: e instanceof Fail ? e.status : 500, headers: h });
    }
  },
};
