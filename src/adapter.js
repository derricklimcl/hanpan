// Hanpan standalone: provides window.claude.use('db' | 'user' | 'assets') on top of Firebase
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, connectAuthEmulator, GoogleAuthProvider, linkWithPopup, signInWithPopup, signInWithCredential, signOut, linkWithCredential } from 'firebase/auth';
import { initializeFirestore, doc, getDoc, setDoc, deleteDoc, onSnapshot, collection, getDocs, runTransaction, connectFirestoreEmulator, query, where } from 'firebase/firestore';

let ready = null;
function start() {
  if (ready) return ready;
  ready = (async () => {
    const cfg = window.HP_FIREBASE;
    if (!cfg || !cfg.apiKey) throw new Error('Firebase is not configured');
    const app = initializeApp(cfg);
    const auth = getAuth(app);
    const fs = initializeFirestore(app, { ignoreUndefinedProperties: true });
    if (window.HP_EMU) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectFirestoreEmulator(fs, '127.0.0.1', 8080); }
    await auth.authStateReady();
    if (!auth.currentUser) await signInAnonymously(auth);
    seen({ auth, fs });
    return { auth, fs };
  })();
  ready.catch(e => console.warn('Hanpan online play unavailable:', e));
  return ready;
}

// Firestore cannot hold arrays inside arrays, so each document is stored as JSON text.
const enc = d => ({ j: JSON.stringify(d), t: Date.now() });
const dec = s => { if (!s.exists()) return undefined; const v = s.data(); if (v.j === undefined) { const { t, ...rest } = v; return rest; } try { return JSON.parse(v.j); } catch (e) { return undefined; } };
// usernames, friend requests and café league records keep plain fields so the security rules can check who wrote them
const PLAIN = /^(handles|freq|cafes|cafecodes|regulars|visits|plays|levelups)\//;
const encFor = (path, d) => PLAIN.test(path) ? { ...JSON.parse(JSON.stringify(d)), t: Date.now() } : enc(d);
const wrap = s => { const d = dec(s); return { id: s.id, exists: d !== undefined, data: () => d, metadata: { fromCache: s.metadata.fromCache, hasPendingWrites: s.metadata.hasPendingWrites } }; };
const qwrap = q => { const docs = q.docs.map(wrap).filter(d => d.exists); return { docs, size: docs.length, empty: !docs.length, metadata: { fromCache: q.metadata.fromCache } }; };

function makeDb({ auth, fs }) {
  const D = path => {
    const ref = doc(fs, path);
    return {
      id: ref.id, path,
      get: async () => wrap(await getDoc(ref)),
      set: async d => { await setDoc(ref, encFor(path, d)); },
      update: async d => { const cur = dec(await getDoc(ref)) || {}; await setDoc(ref, encFor(path, { ...cur, ...d })); },
      delete: async () => { await deleteDoc(ref); },
      acquire: async ({ holder, ttlMs = 4000 } = {}) => {
        const lref = doc(fs, 'leases/' + path.replace(/\//g, '~'));
        try {
          return await runTransaction(fs, async tx => {
            const l = await tx.get(lref); const now = Date.now();
            const cur = l.exists() ? l.data() : null;
            if (cur && cur.exp > now && cur.h !== holder) return { acquired: false };
            tx.set(lref, { h: holder || auth.currentUser.uid, exp: now + ttlMs });
            return { acquired: true };
          });
        } catch (e) { return { acquired: false }; }
      },
      onSnapshot: (f, err) => onSnapshot(ref, s => f(wrap(s)), e => err && err(e)),
    };
  };
  const C = path => ({
    path, doc: id => D(path + '/' + id),
    get: async () => qwrap(await getDocs(collection(fs, path))),
    onSnapshot: (f, err) => onSnapshot(collection(fs, path), q => f(qwrap(q)), e => err && err(e)),
    where: (field, op, val) => { const q = query(collection(fs, path), where(field, op, val)); return {
      get: async () => qwrap(await getDocs(q)),
      onSnapshot: (f, err) => onSnapshot(q, r => f(qwrap(r)), e => err && err(e)),
    }; },
  });
  return Object.freeze({ doc: D, collection: C });
}

// profile photos: stored as small JPEG data in photos/<uid>_<n>
const photoCache = {}; const photoLoading = {};
window.HP_PHOTO = id => {
  if (photoCache[id]) return photoCache[id];
  if (!photoLoading[id]) photoLoading[id] = start().then(async ({ fs }) => {
    const d = dec(await getDoc(doc(fs, 'photos/' + id)));
    if (d && typeof d.d === 'string' && d.d.startsWith('data:image/jpeg;base64,')) {
      photoCache[id] = d.d;
      document.querySelectorAll('img[data-photo]').forEach(img => { if (img.dataset.photo === id) img.src = d.d; });
    }
  }).catch(() => {});
  return 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
};
async function shrink(blob) {
  const img = await createImageBitmap(blob);
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const m = Math.min(img.width, img.height);
  c.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, 128, 128);
  return c.toDataURL('image/jpeg', 0.8);
}

// members/<uid>: one small write per player per day, read only by the admin page (sign-ups, active days, contact)
async function seen({ auth, fs }, force) {
  try {
    const u = auth.currentUser; if (!u) return;
    const n = new Date(), day = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0');
    const key = 'hp-seen-' + u.uid;
    if (!force && localStorage.getItem(key) === day) return;
    const ref = doc(fs, 'members/' + u.uid);
    let d = [];
    try { const s = await getDoc(ref); const x = s.exists() ? s.data().d : null; if (Array.isArray(x)) d = x.filter(v => typeof v === 'string'); } catch (e) {}
    if (!d.includes(day)) d = [...d, day].slice(-90);
    const g = u.providerData.find(p => p.providerId === 'google.com');
    await setDoc(ref, { g: !!g, e: g && u.email ? u.email : '', n: g ? String(g.displayName || '').slice(0, 80) : '',
      c: Date.parse(u.metadata.creationTime) || Date.now(), s: Date.now(), d, t: Date.now() });
    localStorage.setItem(key, day);
  } catch (e) { /* rules not published yet, or offline: skip quietly */ }
}

// sign-in: everyone starts as a guest; Google sign-in keeps the guest's stats by linking the account
window.HP_AUTH = {
  info: async () => { const { auth } = await start(); const u = auth.currentUser; const g = u && u.providerData.find(p => p.providerId === 'google.com');
    return { guest: !g, name: g ? (g.displayName || '') : '', email: g ? (g.email || '') : '', photo: g ? (g.photoURL || '') : '' }; },
  google: async () => {
    const { auth } = await start(); const prov = new GoogleAuthProvider(); prov.setCustomParameters({ prompt: 'select_account' });
    const u = auth.currentUser;
    try {
      if (u && u.isAnonymous) await linkWithPopup(u, prov); else await signInWithPopup(auth, prov);
      await seen({ auth, fs: (await start()).fs }, true);
      return { ok: true, switched: false };
    } catch (e) {
      if (e && (e.code === 'auth/credential-already-in-use' || e.code === 'auth/email-already-in-use')) {
        const cred = GoogleAuthProvider.credentialFromError(e); if (!cred) throw e;
        await signInWithCredential(auth, cred); return { ok: true, switched: true };
      }
      throw e;
    }
  },
  signOut: async () => { const { auth } = await start(); await signOut(auth); },
  uid: async () => { const { auth } = await start(); return auth.currentUser ? auth.currentUser.uid : ''; },
};
if (window.HP_EMU) window.HP_AUTH.emuGoogle = async (sub, name) => { // emulator only: fake Google account for tests
  const { auth } = await start(); const cred = GoogleAuthProvider.credential(JSON.stringify({ sub, email: sub + '@example.com', name, email_verified: true }));
  try { await linkWithCredential(auth.currentUser, cred); await seen({ auth, fs: (await start()).fs }, true); return { switched: false }; }
  catch (e) { const c2 = GoogleAuthProvider.credentialFromError(e) || cred; await signInWithCredential(auth, c2); return { switched: true }; }
};
window.HP_STANDALONE = true;
window.claude = Object.freeze({
  use: async name => {
    let r; try { r = await start(); } catch (e) { return null; }
    if (name === 'db') return makeDb(r);
    if (name === 'user') return Object.freeze({ id: async () => r.auth.currentUser.uid, isOwner: async () => false, canEdit: async () => true, can: async () => true });
    if (name === 'assets') return Object.freeze({
      upload: async blob => {
        const id = r.auth.currentUser.uid + '_' + Math.random().toString(36).slice(2, 8);
        const d = await shrink(blob);
        await setDoc(doc(r.fs, 'photos/' + id), enc({ d }));
        photoCache[id] = d; return { id };
      },
    });
    return null;
  },
});
