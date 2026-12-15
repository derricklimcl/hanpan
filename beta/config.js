// Firebase web app config (these values are public by design)
window.HP_FIREBASE = window.HP_FIREBASE || {
  apiKey: "AIzaSyBOWSi54KNNbpU7sb-9G9xa3sjFIWfz5V0",
  authDomain: "hanpan-85009.firebaseapp.com",
  projectId: "hanpan-85009",
  storageBucket: "hanpan-85009.firebasestorage.app",
  messagingSenderId: "421036623161",
  appId: "1:421036623161:web:adcd51897a728d40f714e8"
};
// Sign in with Lezeki: the button shows once clientId and worker are filled in (both public values)
window.HP_LEZEKI = window.HP_LEZEKI || {
  authorize: "https://lezeki-wallet.vercel.app/oidc/authorize",
  redirect: "https://derricklimcl.github.io/hanpan/auth/lezeki/",
  clientId: "",   // Hanpan's client id from Lezeki
  worker: ""      // e.g. https://hanpan-lezeki.<your-subdomain>.workers.dev
};
