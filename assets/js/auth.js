/* UniMind Robotics website: accounts (sign up, log in, my account) with Firebase Authentication
   and Cloud Firestore. Settings: the "firebase" section of assets/js/config.js.
   Until Firebase is set up, the Log in button opens a page that says accounts are coming soon. */
const C = window.UNIMIND || {};
const F = C.firebase || {};
const configured = Boolean(F.apiKey && F.projectId);
const SDK = `https://www.gstatic.com/firebasejs/${C.firebaseSdk || '13.5.1'}`;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const page = document.body.dataset.page || '';

const state = { ready: false, user: null, profile: null };
const listeners = new Set();
const api = {
  configured,
  get user() {
    return state.user;
  },
  get profile() {
    return state.profile;
  },
  onChange(fn) {
    listeners.add(fn);
    if (state.ready) fn(state);
    return () => listeners.delete(fn);
  },
  saveOrder: async () => null,
};
window.UnimindAuth = api;
const emit = () => {
  state.ready = true;
  updateHeader();
  listeners.forEach((fn) => fn(state));
  document.dispatchEvent(new CustomEvent('unimind-auth', { detail: state }));
};

function firstName(user, profile) {
  const name = profile?.name || user?.displayName || user?.email || '';
  return name.split(/[\s@]/)[0] || 'Account';
}
function updateHeader() {
  $$('[data-account]').forEach((a) => {
    const label = $('.label', a);
    if (state.user) {
      a.href = 'account.html';
      a.classList.add('is-signed-in');
      if (label) label.textContent = firstName(state.user, state.profile);
      a.setAttribute('aria-label', 'My account');
    } else {
      a.href = page === 'login' ? '#' : `login.html?next=${encodeURIComponent(location.pathname.split('/').pop() || 'index.html')}`;
      a.classList.remove('is-signed-in');
      if (label) label.textContent = 'Log in';
      a.setAttribute('aria-label', 'Log in or sign up');
    }
  });
}

// friendly messages for Firebase error codes
const MESSAGES = {
  'auth/invalid-email': 'That email address does not look right.',
  'auth/missing-password': 'Please type your password.',
  'auth/weak-password': 'Choose a password with at least 6 characters.',
  'auth/email-already-in-use': 'There is already an account with this email. Log in instead, or reset your password.',
  'auth/invalid-credential': 'Wrong email or password. Please try again.',
  'auth/wrong-password': 'Wrong email or password. Please try again.',
  'auth/user-not-found': 'Wrong email or password. Please try again.',
  'auth/too-many-requests': 'Too many tries. Please wait a few minutes or reset your password.',
  'auth/popup-closed-by-user': 'The Google window was closed before signing in.',
  'auth/network-request-failed': 'No internet connection. Please check your connection and try again.',
  'auth/unauthorized-domain': 'This website address is not yet allowed in Firebase (Authentication > Settings > Authorized domains).',
  'permission-denied': 'Saving was not allowed. Please log in again.',
};
const friendly = (error) => MESSAGES[error?.code] || error?.message || 'Something went wrong. Please try again.';

function nextPage() {
  const next = new URLSearchParams(location.search).get('next') || 'account.html';
  return /^[\w-]+\.html(#[\w-]+)?$/.test(next) ? next : 'account.html';
}

function showMessage(box, text, kind = 'error') {
  if (!box) return;
  box.textContent = text;
  box.className = `auth-msg is-${kind}`;
  box.hidden = !text;
}

async function start() {
  if (!configured) {
    emit();
    setupPagesWithoutFirebase();
    return;
  }
  const [{ initializeApp }, A, D] = await Promise.all([
    import(`${SDK}/firebase-app.js`),
    import(`${SDK}/firebase-auth.js`),
    import(`${SDK}/firebase-firestore.js`),
  ]);
  const app = initializeApp({ apiKey: F.apiKey, authDomain: F.authDomain, projectId: F.projectId, appId: F.appId, storageBucket: F.storageBucket, messagingSenderId: F.messagingSenderId });
  const auth = A.getAuth(app);
  // long polling: a plain request/response connection that works through every network and proxy
  const db = D.initializeFirestore(app, { experimentalForceLongPolling: true });
  if (F.emulator) {
    // automated tests only (Firebase Local Emulator Suite)
    A.connectAuthEmulator(auth, `http://${F.emulator.host || '127.0.0.1'}:${F.emulator.authPort || 9099}`, { disableWarnings: true });
    D.connectFirestoreEmulator(db, F.emulator.host || '127.0.0.1', F.emulator.firestorePort || 8085);
  }
  auth.useDeviceLanguage();

  const loadProfile = async (user) => {
    try {
      const snap = await D.getDoc(D.doc(db, 'users', user.uid));
      return snap.exists() ? snap.data() : null;
    } catch {
      return null;
    }
  };
  const saveProfile = async (user, data) => {
    const clean = {
      name: String(data.name || '').slice(0, 80),
      role: String(data.role || '').slice(0, 30),
      school: String(data.school || '').slice(0, 120),
      phone: String(data.phone || '').slice(0, 30),
      city: String(data.city || '').slice(0, 80),
      email: user.email || '',
      updatedAt: D.serverTimestamp(),
    };
    await D.setDoc(D.doc(db, 'users', user.uid), clean, { merge: true });
    if (clean.name && clean.name !== user.displayName) await A.updateProfile(user, { displayName: clean.name });
    state.profile = { ...(state.profile || {}), ...clean };
    emit();
  };

  api.saveOrder = async (order) => {
    if (!state.user) return null;
    // the full order, for UniMind staff (Firebase console > Firestore > orders)
    const ref = await D.addDoc(D.collection(db, 'orders'), {
      ...order,
      uid: state.user.uid,
      email: state.user.email || '',
      status: order.paid ? 'paid' : 'new',
      createdAt: D.serverTimestamp(),
    });
    // a short summary in the customer's own profile, so "My orders" opens instantly
    const summary = {
      ref: order.ref,
      date: Date.now(),
      status: order.paid ? 'paid' : 'sent',
      totalText: order.totalText || '',
      items: (order.items || []).map((i) => ({ name: i.name, qty: i.qty })),
    };
    await D.setDoc(D.doc(db, 'users', state.user.uid), { orders: D.arrayUnion(summary) }, { merge: true });
    state.profile = { ...(state.profile || {}), orders: [...(state.profile?.orders || []), summary] };
    return ref.id;
  };
  api.signOut = () => A.signOut(auth);

  A.onAuthStateChanged(auth, async (user) => {
    state.user = user;
    state.profile = user ? await loadProfile(user) : null;
    emit();
  });

  if (page === 'login') setupLoginPage({ A, auth, saveProfile });
  if (page === 'account') setupAccountPage({ A, D, auth, db, saveProfile });
}

function setupPagesWithoutFirebase() {
  $$('[data-auth-unavailable]').forEach((el) => (el.hidden = false));
  $$('[data-auth-forms]').forEach((el) => (el.hidden = true));
}

// ── Log in / Sign up page ─────────────────────────────────────────────────
function setupLoginPage({ A, auth, saveProfile }) {
  const tabs = $$('[data-auth-tab]');
  const panels = $$('[data-auth-panel]');
  const msg = $('[data-auth-msg]');
  const show = (name) => {
    tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.authTab === name)));
    panels.forEach((p) => (p.hidden = p.dataset.authPanel !== name));
    showMessage(msg, '');
    history.replaceState(null, '', `${location.pathname}${location.search}${name === 'signup' ? '#signup' : ''}`);
  };
  tabs.forEach((t) => t.addEventListener('click', () => show(t.dataset.authTab)));
  $$('[data-switch]').forEach((b) => b.addEventListener('click', () => show(b.dataset.switch)));
  if (location.hash === '#signup') show('signup');

  let redirecting = false;
  api.onChange(({ user }) => {
    if (user && !redirecting) {
      redirecting = true;
      location.href = nextPage();
    }
  });
  const busy = (form, on) => $$('button, input, select', form).forEach((el) => (el.disabled = on));

  $('#login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    busy(form, true);
    try {
      await A.signInWithEmailAndPassword(auth, form.email.value.trim(), form.password.value);
    } catch (error) {
      showMessage(msg, friendly(error));
      busy(form, false);
    }
  });

  $('#signup-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (form.password.value !== form.confirm.value) {
      showMessage(msg, 'The two passwords are not the same.');
      return;
    }
    if (!form.name.value.trim()) {
      showMessage(msg, 'Please type your name.');
      return;
    }
    busy(form, true);
    redirecting = true; // save the profile first, then go to the account page
    try {
      const { user } = await A.createUserWithEmailAndPassword(auth, form.email.value.trim(), form.password.value);
      await saveProfile(user, { name: form.name.value.trim(), role: form.role.value, school: form.school.value.trim() });
      try {
        await A.sendEmailVerification(user);
      } catch {
        /* can be sent again from My account */
      }
      location.href = nextPage();
    } catch (error) {
      redirecting = false;
      showMessage(msg, friendly(error));
      busy(form, false);
    }
  });

  $$('[data-google]').forEach((b) => b.addEventListener('click', async () => {
    try {
      const provider = new A.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await A.signInWithPopup(auth, provider);
    } catch (error) {
      showMessage(msg, friendly(error));
    }
  }));

  $('[data-forgot]')?.addEventListener('click', async () => {
    const email = $('#login-form').email.value.trim();
    if (!email) {
      showMessage(msg, 'Type your email address above, then click "Forgot password?" again.');
      return;
    }
    try {
      await A.sendPasswordResetEmail(auth, email);
      showMessage(msg, `If there is an account for ${email}, we have sent an email to reset the password. Check your inbox and spam folder.`, 'ok');
    } catch (error) {
      showMessage(msg, friendly(error));
    }
  });
}

// ── My account page ───────────────────────────────────────────────────────
function setupAccountPage({ A, D, auth, db, saveProfile }) {
  const msg = $('[data-auth-msg]');
  let filled = false;
  api.onChange(async ({ user, profile }) => {
    if (!user) {
      location.href = 'login.html?next=account.html';
      return;
    }
    $('[data-account-page]').hidden = false;
    $$('[data-account-loading]').forEach((el) => (el.hidden = true));
    $('[data-account-name]').textContent = profile?.name || user.displayName || 'Ubot coder';
    $('[data-account-email]').textContent = user.email || '';
    $('[data-account-initial]').textContent = (profile?.name || user.displayName || user.email || '?').trim()[0].toUpperCase();
    $('[data-verified]').hidden = !user.emailVerified;
    $('[data-unverified]').hidden = user.emailVerified;
    if (!filled) {
      filled = true;
      const form = $('#profile-form');
      form.name.value = profile?.name || user.displayName || '';
      form.role.value = profile?.role || '';
      form.school.value = profile?.school || '';
      form.phone.value = profile?.phone || '';
      form.city.value = profile?.city || '';
      loadOrders();
    }
  });

  $('#profile-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    try {
      await saveProfile(auth.currentUser, Object.fromEntries(new FormData(form).entries()));
      showMessage(msg, 'Your details are saved.', 'ok');
    } catch (error) {
      showMessage(msg, friendly(error));
    }
  });
  $('[data-resend]')?.addEventListener('click', async () => {
    try {
      await A.sendEmailVerification(auth.currentUser);
      showMessage(msg, 'We sent you a new email to confirm your address.', 'ok');
    } catch (error) {
      showMessage(msg, friendly(error));
    }
  });
  $('[data-reset-password]')?.addEventListener('click', async () => {
    try {
      await A.sendPasswordResetEmail(auth, auth.currentUser.email);
      showMessage(msg, 'We sent you an email to change your password.', 'ok');
    } catch (error) {
      showMessage(msg, friendly(error));
    }
  });
  $('[data-signout]')?.addEventListener('click', async () => {
    await A.signOut(auth);
    location.href = 'index.html';
  });

  function loadOrders() {
    const box = $('[data-orders]');
    const orders = [...(state.profile?.orders || [])].sort((x, y) => (y.date || 0) - (x.date || 0));
    if (!orders.length) {
      box.innerHTML = '<p class="muted">No orders yet. <a href="shop.html">Visit the shop</a>.</p>';
      return;
    }
    box.innerHTML = orders.map((o) => `
      <div class="order-row">
        <div><b>${esc(o.ref)}</b><span class="muted small">${o.date ? new Date(o.date).toLocaleDateString() : ''}</span></div>
        <div class="small">${(o.items || []).map((i) => `${i.qty} x ${esc(i.name)}`).join('<br>')}</div>
        <div><span class="tag ${o.status === 'paid' ? 'tag-green' : 'tag-yellow'}">${o.status === 'paid' ? 'Paid' : 'Sent'}</span><div class="small muted">${esc(o.totalText || '')}</div></div>
      </div>`).join('');
  }
}

start().catch((error) => {
  console.error('Accounts could not start', error);
  emit();
  setupPagesWithoutFirebase();
  $$('[data-auth-unavailable] [data-reason]').forEach((el) => (el.textContent = 'Accounts could not load. Please check your internet connection and refresh the page.'));
});
