/* Reach Point Capital — the access pages (/access/…): sign in, create an account, confirm an email address, reset a password,
   two-step sign-in, account settings and enterprise requests. It talks to the Tranche_ API at /tranche/api (the same address as the
   page, which Vercel forwards), so the site's Content-Security-Policy (script-src 'self', connect-src 'self') needs nothing added.

   What this file promises:
   - Anything that came from a server or a person is put on the page with textContent, never as HTML.
   - Passwords and codes are read from the form, sent once, and the fields are blanked. Nothing is kept in storage or in the address.
   - A one-time link token (?token=) is taken out of the address bar before anything else happens and lives only in memory.
   - A page that shows account details is reloaded if the browser brings it back from its back/forward cache. */
(() => {
'use strict';
const API = '/tranche/api';
const main = document.querySelector('main[data-view]');
if (!main) return;
const view = main.dataset.view;
const $ = (q, root = main) => root.querySelector(q);
const $$ = (q, root = main) => [...root.querySelectorAll(q)];

// ---------------------------------------------------------------- the address: a one-time token, and where to go afterwards
const params = new URLSearchParams(location.search);
const token = params.get('token') || '';
const rawReturn = params.get('return') || '';
if (token) {
  params.delete('token');
  history.replaceState(null, '', location.pathname + (params.toString() ? `?${params}` : '') + location.hash);
}
window.addEventListener('pageshow', (e) => { if (e.persisted && view !== 'hub') location.reload(); });

let returnOrigins = [];
const PATH = /^\/(?!\/)[A-Za-z0-9._~!$&'()*+,;=:@%/?#-]{0,299}$/;
/** Where to go after signing in: a path on this site, or an address whose origin the server lists. Anything else is nothing. */
function returnTarget() {
  const r = rawReturn;
  if (!r || r.length > 300 || /[\\\u0000-\u001f\u007f]/.test(r)) return '';
  if (PATH.test(r)) return r;
  try {
    const u = new URL(r);
    const local = u.hostname === 'localhost' || u.hostname === '127.0.0.1';
    if ((u.protocol === 'https:' || (u.protocol === 'http:' && local)) && !u.username && !u.password && returnOrigins.includes(u.origin.toLowerCase())) return u.href;
  } catch (_) { /* not an address */ }
  return '';
}
/** Where Google brings the visitor back: a listed sister site (Multiple) or a Tranche_ route. The server accepts nothing else. */
function googleReturn() {
  const t = returnTarget();
  if (t && !PATH.test(t)) return t;
  const m = /^\/tranche\/(?:\?[^#]*)?#(\/[A-Za-z0-9._~/-]{0,150})$/.exec(rawReturn);
  return m ? m[1] : '/';
}
const signInHref = (back) => `/access/?return=${encodeURIComponent(back)}`;

// ---------------------------------------------------------------- talking to the server
let csrf = '';
let user = null;
let config = {};

/** One request to the API. Never throws: a network failure is a result like any other. */
async function call(method, path, body, retry = true) {
  const headers = { accept: 'application/json' };
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (csrf && method !== 'GET') headers['x-tranche-csrf'] = csrf;
  let res;
  try {
    res = await fetch(API + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), credentials: 'same-origin', cache: 'no-store' });
  } catch (_) {
    return { ok: false, status: 0, data: { error: 'We could not reach the server. Check your connection and try again.' } };
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok && res.status === 403 && retry && csrf && /security token/i.test(data.error || '')) {
    await loadMe(); // the token went stale: ask for a fresh one and send the request once more
    if (csrf) return call(method, path, body, false);
  }
  return { ok: res.ok, status: res.status, data: data && typeof data === 'object' ? data : {} };
}

async function loadMe() {
  const r = await call('GET', '/me');
  if (r.ok && typeof r.data.csrf === 'string' && r.data.csrf) {
    user = r.data;
    csrf = r.data.csrf;
  } else {
    user = null;
    csrf = '';
  }
  return r;
}

const failure = (r) =>
  (typeof r.data.error === 'string' && r.data.error) ||
  (r.status === 429 ? 'Too many tries. Wait a minute and try again.' : !r.status || r.status >= 500 ? 'Something went wrong on our side. Try again in a minute.' : 'That did not work. Check what you entered and try again.');

// ---------------------------------------------------------------- small page helpers
const notice = $('[data-notice]');
function say(kind, text) {
  if (!notice) return;
  notice.className = `notice${kind ? ` ${kind}` : ''}`;
  notice.textContent = text || '';
}
const panel = (name) => $(`[data-panel="${name}"]`);
const show = (name, on = true) => { const e = panel(name); if (e) e.hidden = !on; };
const field = (name) => $(`[data-f="${name}"]`);
const setText = (name, text) => { const e = field(name); if (e) e.textContent = text; };
const blank = (form, ...names) => names.forEach((n) => { if (form.elements[n]) form.elements[n].value = ''; });

/** Runs `fn(form, values)` when the form is sent, with the button held down until it is done, so a double press sends once. */
function onSubmit(name, fn) {
  const form = $(`[data-form="${name}"]`);
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const button = $('button[type="submit"]', form);
    if (button.disabled) return;
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    try {
      await fn(form, Object.fromEntries(new FormData(form)));
    } finally {
      button.disabled = false;
      button.removeAttribute('aria-busy');
    }
  });
}
function onClick(selector, fn) {
  const b = $(selector);
  if (!b) return;
  b.addEventListener('click', async () => {
    if (b.disabled) return;
    b.disabled = true;
    try { await fn(b); } finally { b.disabled = false; }
  });
}
const trimmed = (v) => (typeof v === 'string' ? v.trim() : '');

async function signOut() {
  await call('POST', '/auth/logout');
  location.assign('/access/');
}
function sendToSignIn(back) {
  const link = $('[data-signin-link]');
  if (link) link.href = signInHref(back);
}
function unavailable(text) {
  $$('form, [data-panel]').forEach((e) => { e.hidden = true; });
  say('err', text || 'Accounts are not available right now. Please try again later.');
}

// ---------------------------------------------------------------- sign in (/access/)
function hub() {
  let challenge = '';
  let unconfirmed = '';
  let done = !!user;
  const KINDS = { individual: 'Individual', enterprise: 'Enterprise' };
  const picked = () => (Object.hasOwn(KINDS, location.hash.slice(1)) ? location.hash.slice(1) : '');
  const only = (name) => ['choose', 'signin', 'code', 'signed-in', 'resend'].forEach((n) => show(n, n === name));
  /** The two choices, or the email and password for the one picked. The pick is in the address, so the Back button works. */
  const step = () => {
    const kind = picked();
    only(kind ? 'signin' : 'choose');
    if (!kind) return;
    setText('picked', KINDS[kind]);
    $$('[data-for]').forEach((e) => { e.hidden = e.dataset.for !== kind; });
  };

  if (config.google) {
    const g = $('[data-google]');
    if (g) g.hidden = false;
    const link = $('[data-google-link]');
    if (link) link.href = `${API}/auth/google/start?return=${encodeURIComponent(googleReturn())}`;
  }
  if (user) {
    const t = returnTarget();
    if (t) { location.replace(t); return; }
    only('signed-in');
    setTextOf('[data-signed-as]', `You are signed in as ${user.email}.`);
  } else step();
  window.addEventListener('hashchange', () => {
    if (done) return;
    challenge = '';
    say('');
    step();
    const email = $('#email');
    if (picked() && email) email.focus();
  });

  onSubmit('login', async (form, v) => {
    const email = trimmed(v.email);
    if (!email || !v.password) return say('err', 'Enter your email address and password.');
    say('');
    show('resend', false);
    const r = await call('POST', '/auth/login', { email, password: v.password });
    blank(form, 'password');
    if (r.ok && r.data.status === 'mfa_required' && typeof r.data.challenge === 'string') {
      challenge = r.data.challenge;
      only('code');
      const code = $('#code');
      if (code) code.focus();
      return;
    }
    if (r.ok) return finish();
    say('err', failure(r));
    if (r.data.kind === 'EmailNotVerified') { unconfirmed = email; show('resend', true); }
  });

  onSubmit('login2fa', async (form, v) => {
    const code = trimmed(v.code);
    if (!code) return say('err', 'Enter the code from your authenticator app, or a recovery code.');
    say('');
    const r = await call('POST', '/auth/login/2fa', { challenge, code });
    blank(form, 'code');
    if (r.ok) {
      if (r.data.usedRecoveryCode) {
        const left = Number(r.data.recoveryCodesLeft) || 0;
        done = true;
        only('signed-in');
        setTextOf('[data-signed-as]', `You are signed in. You used a recovery code; ${left} ${left === 1 ? 'is' : 'are'} left. You can make new ones in your account settings.`);
        return;
      }
      return finish();
    }
    say('err', failure(r));
    if (r.data.kind === 'ChallengeExpired') { challenge = ''; step(); }
  });

  onClick('[data-restart]', () => { challenge = ''; say(''); step(); });
  onClick('[data-signout]', signOut);
  onClick('[data-resend]', async () => {
    const r = await call('POST', '/auth/resend-verification', { email: unconfirmed });
    say(r.status === 202 ? 'ok' : 'err', r.status === 202 ? 'If that address is waiting for confirmation, we have sent a new link.' : failure(r));
  });
}
function setTextOf(selector, text) { const e = $(selector); if (e) e.textContent = text; }
function finish() { location.assign(returnTarget() || '/access/account/'); }

// ---------------------------------------------------------------- create an account (/access/register/)
function register() {
  let sentTo = '';
  if (user) say('', `You are signed in as ${user.email}.`);
  onSubmit('register', async (form, v) => {
    const email = trimmed(v.email);
    if (!email) return say('err', 'Enter your email address.');
    if (typeof v.password !== 'string' || v.password.length < 12) return say('err', 'Use at least 12 characters for the password.');
    if (v.password !== v.password2) return say('err', 'The two passwords do not match.');
    say('');
    const r = await call('POST', '/auth/register', { email, password: v.password, name: trimmed(v.name) });
    blank(form, 'password', 'password2');
    if (r.status !== 202) return say('err', failure(r));
    sentTo = email;
    setTextOf('[data-sent-to]', email);
    show('form', false);
    show('sent', true);
  });
  onClick('[data-resend]', async () => {
    const r = await call('POST', '/auth/resend-verification', { email: sentTo });
    say(r.status === 202 ? 'ok' : 'err', r.status === 202 ? 'If that address is waiting for confirmation, we have sent a new link.' : failure(r));
  });
}

// ---------------------------------------------------------------- confirm an email address (/access/verify/)
function verify() {
  if (!token) {
    show('missing', true);
    return say('err', 'This link is incomplete.');
  }
  show('ready', true);
  onClick('[data-confirm]', async () => {
    const r = await call('POST', '/auth/verify-email', { token });
    if (r.ok) {
      show('ready', false);
      show('done', true);
      return say('ok', r.data.result === 'email_changed' ? 'Your new email address is confirmed. Use it to sign in from now on.' : 'Your email address is confirmed. You can sign in now.');
    }
    show('ready', false);
    show('missing', true);
    say('err', failure(r));
  });
}

// ---------------------------------------------------------------- forgot and reset a password
function forgot() {
  onSubmit('forgot', async (form, v) => {
    const email = trimmed(v.email);
    if (!email) return say('err', 'Enter your email address.');
    const r = await call('POST', '/auth/password/forgot', { email });
    if (r.status !== 202) return say('err', failure(r));
    form.hidden = true;
    say('ok', 'If there is an account for that address, we have sent a link. It works once and lasts 30 minutes.');
  });
}
function reset() {
  if (!token) return show('missing', true);
  const form = $('[data-form="reset"]');
  if (form) form.hidden = false;
  onSubmit('reset', async (f, v) => {
    if (typeof v.password !== 'string' || v.password.length < 12) return say('err', 'Use at least 12 characters for the password.');
    if (v.password !== v.password2) return say('err', 'The two passwords do not match.');
    const r = await call('POST', '/auth/password/reset', { token, password: v.password });
    blank(f, 'password', 'password2');
    if (r.ok) {
      f.hidden = true;
      show('done', true);
      return say('ok', 'Your password is changed and every device is signed out. Sign in with the new one.');
    }
    say('err', failure(r));
    if (r.data.kind === 'InvalidToken') { f.hidden = true; show('missing', true); }
  });
}

// ---------------------------------------------------------------- add Google to an account (/access/link-google/)
function linkGoogle() {
  if (!token) return show('missing', true);
  if (!user) {
    show('signin', true);
    return sendToSignIn(`/access/link-google/?token=${token}`);
  }
  show('ready', true);
  setTextOf('[data-signed-as]', user.email);
  onClick('[data-confirm]', async () => {
    const r = await call('POST', '/me/google/link', { token });
    if (!r.ok) return say('err', failure(r));
    show('ready', false);
    show('done', true);
    say('ok', 'Google is now added. You can sign in with Google or with your password.');
  });
}

// ---------------------------------------------------------------- account settings (/access/account/)
function showCodes(codes) {
  const list = field('codes');
  list.textContent = '';
  for (const c of codes) {
    const li = document.createElement('li');
    li.textContent = c;
    list.appendChild(li);
  }
  show('codes', true);
}
const hideCodes = () => { const l = field('codes'); if (l) l.textContent = ''; show('codes', false); };

function enterpriseText(u) {
  const status = (u.enterprise && u.enterprise.status) || 'none';
  if (status === 'approved') {
    return { text: `Approved. This account has enterprise access.${u.twoFactor && u.twoFactor.enabled ? '' : ' Two-step sign-in is required: turn it on above.'}`, link: '' };
  }
  if (status === 'pending') return { text: 'Your request is waiting for review. We review requests individually and will email you.', link: '' };
  if (status === 'declined') return { text: 'Your last request was declined. You can ask again after a day.', link: 'Request again' };
  if (status === 'revoked') return { text: 'Enterprise access was withdrawn from this account. You can ask again after a day.', link: 'Request again' };
  return { text: 'This is an individual account. Enterprise access is by request, and we review requests individually.', link: 'Request enterprise access' };
}

function renderAccount() {
  const u = user;
  const methods = (u.methods && u.methods) || {};
  const tf = u.twoFactor || {};
  setText('name', u.name || u.email);
  setText('email', u.email);
  setText('verified', u.emailVerified ? 'Confirmed' : 'Not confirmed');
  const pill = field('verified');
  if (pill) pill.classList.toggle('good', !!u.emailVerified);
  setText('type', u.type === 'enterprise' ? 'Enterprise' : 'Individual');
  setText('methods', [methods.password ? 'Email and password' : '', methods.google ? 'Google' : ''].filter(Boolean).join(' and ') || 'Email');

  const n = Number(tf.recoveryCodesLeft) || 0;
  setText('mfa-text', !tf.available
    ? 'Two-step sign-in is not set up on this server yet.'
    : tf.enabled
      ? `On. ${n} recovery ${n === 1 ? 'code is' : 'codes are'} left.${tf.required ? ' It is required on enterprise accounts.' : ''}`
      : methods.password
        ? 'Off. When it is on, signing in needs a six-digit code from an app on your phone as well as your password.'
        : 'Two-step sign-in needs a password on the account first. Add one in the Password section.');
  show('mfa-off', !!tf.available && !tf.enabled && !!methods.password);
  show('mfa-on', !!tf.enabled);
  const off = $('[data-form="mfa-off"]');
  if (off) off.hidden = !!tf.required;

  show('pw-none', !methods.password);
  $$('[data-needs-password]').forEach((e) => { e.hidden = !methods.password; });
  $$('[data-needs-mfa]').forEach((e) => { e.hidden = !tf.enabled; });

  const ent = enterpriseText(u);
  setText('ent-text', ent.text);
  const link = field('ent-link');
  if (link) { link.hidden = !ent.link; link.textContent = ent.link; }
}
async function refreshAccount() {
  await loadMe();
  if (!user) return location.assign('/access/');
  renderAccount();
}

function account() {
  if (!user) {
    show('signin', true);
    return sendToSignIn('/access/account/');
  }
  show('main', true);
  renderAccount();

  onClick('[data-signout]', signOut);
  onClick('[data-revoke]', async () => {
    const r = await call('POST', '/me/sessions/revoke-others');
    const n = Number(r.data.ended) || 0;
    say(r.ok ? 'ok' : 'err', r.ok ? (n ? `Signed out ${n} other ${n === 1 ? 'device' : 'devices'}.` : 'There were no other devices signed in.') : failure(r));
  });

  onSubmit('mfa-start', async (form, v) => {
    if (!v.password) return say('err', 'Enter your password.');
    const r = await call('POST', '/me/2fa/setup', { password: v.password });
    blank(form, 'password');
    if (!r.ok) return say('err', failure(r));
    say('');
    setText('mfa-secret', String(r.data.secret || '').replace(/(.{4})/g, '$1 ').trim());
    setText('mfa-uri', String(r.data.otpauthUri || ''));
    form.hidden = true;
    show('mfa-setup', true);
    const code = $('#mfa-code');
    if (code) code.focus();
  });
  onSubmit('mfa-enable', async (form, v) => {
    const r = await call('POST', '/me/2fa/enable', { code: trimmed(v.code) });
    blank(form, 'code');
    if (!r.ok) return say('err', failure(r));
    say('');
    show('mfa-setup', false);
    setText('mfa-secret', '');
    setText('mfa-uri', '');
    await refreshAccount();
    showCodes(Array.isArray(r.data.recoveryCodes) ? r.data.recoveryCodes : []);
  });
  onSubmit('mfa-codes', async (form, v) => {
    if (!v.password || !trimmed(v.code)) return say('err', 'Enter your password and a code from the app.');
    const r = await call('POST', '/me/2fa/recovery-codes', { password: v.password, code: trimmed(v.code) });
    blank(form, 'password', 'code');
    if (!r.ok) return say('err', failure(r));
    say('');
    showCodes(Array.isArray(r.data.recoveryCodes) ? r.data.recoveryCodes : []);
    await refreshAccount();
  });
  onSubmit('mfa-off', async (form, v) => {
    if (!v.password || !trimmed(v.code)) return say('err', 'Enter your password and a code.');
    const r = await call('POST', '/me/2fa/disable', { password: v.password, code: trimmed(v.code) });
    blank(form, 'password', 'code');
    if (!r.ok) return say('err', failure(r));
    hideCodes();
    say('ok', 'Two-step sign-in is off.');
    const start = $('[data-form="mfa-start"]');
    if (start) start.hidden = false;
    await refreshAccount();
  });
  onClick('[data-copy-codes]', async () => {
    const text = $$('li', field('codes')).map((li) => li.textContent).join('\n');
    try { await navigator.clipboard.writeText(text); say('ok', 'Copied. Paste them somewhere safe, such as a password manager.'); }
    catch (_) { say('err', 'Copying is not allowed here. Select the codes and copy them by hand.'); }
  });
  onClick('[data-codes-done]', () => { hideCodes(); say(''); });

  onSubmit('password', async (form, v) => {
    if (!v.current) return say('err', 'Enter your current password.');
    if (typeof v.next !== 'string' || v.next.length < 12) return say('err', 'Use at least 12 characters for the new password.');
    if (v.next !== v.next2) return say('err', 'The two new passwords do not match.');
    const r = await call('POST', '/me/password', { current: v.current, next: v.next });
    blank(form, 'current', 'next', 'next2');
    if (!r.ok) return say('err', failure(r));
    const n = Number(r.data.otherSessionsEnded) || 0;
    say('ok', `Your password is changed.${n ? ` ${n} other ${n === 1 ? 'device was' : 'devices were'} signed out.` : ''}`);
  });
  onSubmit('email', async (form, v) => {
    const email = trimmed(v.email);
    if (!email || !v.password) return say('err', 'Enter the new email address and your password.');
    const body = { email, password: v.password };
    if (trimmed(v.code)) body.code = trimmed(v.code);
    const r = await call('POST', '/me/email', body);
    blank(form, 'password', 'code');
    if (!r.ok) return say('err', failure(r));
    blank(form, 'email');
    say('ok', 'We sent a link to the new address. The change happens when you open it, and the old address is told.');
  });
  onSubmit('delete', async (form, v) => {
    if (user.methods && user.methods.password && !v.password) return say('err', 'Enter your password to delete the account.');
    if (!window.confirm('Delete this account and everything attached to it? This cannot be undone.')) return;
    const body = {};
    if (v.password) body.password = v.password;
    if (trimmed(v.code)) body.code = trimmed(v.code);
    const r = await call('DELETE', '/me', body);
    blank(form, 'password', 'code');
    if (!r.ok) return say('err', failure(r));
    user = null;
    csrf = '';
    show('main', false);
    say('ok', 'Your account and everything attached to it were deleted.');
  });
}

// ---------------------------------------------------------------- ask for enterprise access (/access/enterprise/)
async function enterprise() {
  if (!user) {
    show('signin', true);
    return sendToSignIn('/access/enterprise/');
  }
  const form = $('[data-form="enterprise"]');
  const showStatus = (text, actions) => {
    if (form) form.hidden = true;
    setText('status-text', text);
    const box = field('status-actions');
    box.textContent = '';
    for (const [label, href, quiet] of actions || []) {
      const a = document.createElement('a');
      a.className = `btn${quiet ? ' quiet' : ''}`;
      a.href = href;
      a.textContent = label;
      box.appendChild(a);
    }
    show('status', true);
  };
  const r = await call('GET', '/me/enterprise');
  if (!r.ok) return say('err', failure(r));
  const status = r.data.status;
  if (status === 'approved') return showStatus('Approved. This account has enterprise access.', [['Your account', '/access/account/', false]]);
  if (status === 'pending') return showStatus('Your request is waiting for review. We review requests individually and will email you at ' + user.email + '.', [['Your account', '/access/account/', true]]);
  if (!user.emailVerified) return showStatus('Confirm your email address first. We sent a link to it when you created the account.', [['Your account', '/access/account/', true]]);
  if (status === 'declined') say('', 'Your last request was declined. You can ask again after a day.');
  if (status === 'revoked') say('', 'Enterprise access was withdrawn from this account. You can ask again after a day.');
  if (form) form.hidden = false;

  onSubmit('enterprise', async (f, v) => {
    const body = { company: trimmed(v.company), role: trimmed(v.role), useCase: trimmed(v.useCase), message: trimmed(v.message) };
    if (!body.company || !body.role || !body.useCase) return say('err', 'Fill in your company, your role and what you would use it for.');
    const res = await call('POST', '/me/enterprise', body);
    if (!res.ok) return say('err', failure(res));
    say('ok', `Request sent. We review requests individually and will email you at ${user.email}.`);
    showStatus('Your request is waiting for review.', [['Your account', '/access/account/', true]]);
  });
}

// ---------------------------------------------------------------- start
(async () => {
  const [cfg] = await Promise.all([call('GET', '/auth/config'), loadMe()]);
  if (cfg.status === 404) return unavailable();
  if (!cfg.ok) return unavailable(failure(cfg));
  config = cfg.data;
  returnOrigins = (Array.isArray(config.returnOrigins) ? config.returnOrigins : []).map((s) => String(s).toLowerCase());
  const views = { hub, register, verify, forgot, reset, 'link-google': linkGoogle, account, enterprise };
  if (views[view]) await views[view]();
})();
})();
