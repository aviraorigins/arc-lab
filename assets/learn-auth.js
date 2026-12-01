// Accounts for the course page (1 Dec 2026): Google, GitHub or an email sign-in link, through Firebase Authentication.
// This file only signs people in and out. learn.js asks it for a fresh sign-in token (window.arcAuth.token()) and turns
// that into a lesson pass with our backend. Firebase keeps the sign-in on the device; nothing else is stored here.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  getAuth, onAuthStateChanged, signInWithPopup, signInWithRedirect, getRedirectResult, GoogleAuthProvider, GithubAuthProvider,
  sendSignInLinkToEmail, isSignInWithEmailLink, signInWithEmailLink, signOut, browserLocalPersistence, setPersistence,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';

const firebaseConfig = { apiKey: 'AIzaSyAtDb1iVnjqax_Sj8meB7-aw6GxomtcLJw', authDomain: 'arc-lab-2a0cd.firebaseapp.com', projectId: 'arc-lab-2a0cd', storageBucket: 'arc-lab-2a0cd.firebasestorage.app', messagingSenderId: '438573737011', appId: '1:438573737011:web:11705d3ae2fd0516706f46' };

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const EMAIL_KEY = 'arclab.learn.email';
const say = (t) => { const e = document.querySelector('.lr-err'); if (e) e.textContent = t; };
const friendly = (err) => ({
  'auth/popup-closed-by-user': '', 'auth/cancelled-popup-request': '',
  'auth/account-exists-with-different-credential': 'You already have an account with that email, made another way. Sign in the way you did before (Google, GitHub or email link).',
  'auth/invalid-email': 'That email doesn\'t look right.', 'auth/invalid-action-code': 'That sign-in link has expired or was already used. Ask for a new one.',
  'auth/network-request-failed': 'No connection. Check your internet and try again.',
}[err && err.code] ?? 'Sign-in didn\'t work. Try again, or try another way.');

window.arcAuth = {
  token: async (force) => (auth.currentUser ? auth.currentUser.getIdToken(!!force) : null),
  who: () => (auth.currentUser ? (auth.currentUser.email || auth.currentUser.displayName || 'your account') : ''),
  out: () => signOut(auth),
};

async function popup(provider) {
  say('');
  try { await signInWithPopup(auth, provider); }
  catch (e) {
    if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') {
      try { await signInWithRedirect(auth, provider); } catch (e2) { say(friendly(e2)); }
    } else say(friendly(e));
  }
}

document.querySelector('.lr-google')?.addEventListener('click', () => popup(new GoogleAuthProvider()));
document.querySelector('.lr-github')?.addEventListener('click', () => popup(new GithubAuthProvider()));
document.querySelector('.lr-mail')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.querySelector('#lr-email').value.trim();
  if (!email) return;
  say('Sending your sign-in link…');
  try {
    await sendSignInLinkToEmail(auth, email, { url: `${location.origin}${location.pathname}`, handleCodeInApp: true });
    try { localStorage.setItem(EMAIL_KEY, email); } catch { /* storage blocked: we ask again */ }
    say(`Check ${email} for the sign-in link (look in spam or Promotions too). Open it on this device.`);
  } catch (err) { say(friendly(err)); }
});

(async () => {
  await setPersistence(auth, browserLocalPersistence).catch(() => {});
  getRedirectResult(auth).catch((e) => say(friendly(e)));
  if (isSignInWithEmailLink(auth, location.href)) {
    let email = '';
    try { email = localStorage.getItem(EMAIL_KEY) || ''; } catch { /* blocked */ }
    const finish = async (addr) => {
      try {
        await signInWithEmailLink(auth, addr, location.href);
        try { localStorage.removeItem(EMAIL_KEY); } catch { /* blocked */ }
        history.replaceState(null, '', location.pathname);
      } catch (err) { say(friendly(err)); }
    };
    if (email) await finish(email);
    else {
      // opened on another device: ask for the email on the page, then finish
      say('You opened the link on a different device. Type the same email once more, then press the button.');
      const f = document.querySelector('.lr-mail');
      f.dataset.finish = '1';
      f.addEventListener('submit', (e) => { e.stopImmediatePropagation(); e.preventDefault(); finish(document.querySelector('#lr-email').value.trim()); }, { capture: true, once: true });
    }
  }
  onAuthStateChanged(auth, (user) => document.dispatchEvent(new CustomEvent('arc-auth', { detail: { signedIn: !!user } })));
})();
