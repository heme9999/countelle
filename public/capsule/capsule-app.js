// Client runtime for /c/:slug (recipient) and /c/:slug/manage (creator).
// All user-supplied text is rendered with textContent via el(); never as HTML.
import {
  THEME_COLORS,
  buildIcs,
  draftKey,
  el,
  formatCountdown,
  formatDisplayDate,
  msUntilLocalDate,
  storageKey,
} from './capsule-lib.js';

const root = document.body;
const slug = root.dataset.slug || '';
const page = root.dataset.page;
const origin = window.location.origin;
const tzOffset = -new Date().getTimezoneOffset();
const $ = (id) => document.getElementById(id);

function setStatus(text, isError = false) {
  const s = $('cap-status');
  if (!s) return;
  s.hidden = !text;
  s.textContent = text || '';
  s.classList.toggle('cap-error', Boolean(isError));
}

function readCreds(s) {
  try {
    const raw = localStorage.getItem(storageKey(s));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed.editToken === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

function writeCreds(s, editToken) {
  try {
    localStorage.setItem(storageKey(s), JSON.stringify({ editToken, savedAt: new Date().toISOString() }));
  } catch {
    /* storage may be disabled */
  }
}

async function api(path, { method = 'GET', headers = {}, body } = {}) {
  const init = { method, headers: { ...headers }, credentials: 'same-origin' };
  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  const res = await fetch(path, init);
  let data = {};
  try {
    data = await res.json();
  } catch {
    /* ignore */
  }
  return { status: res.status, ok: res.ok, data };
}

async function copyText(text, button) {
  try {
    await navigator.clipboard.writeText(text);
    const old = button.textContent;
    button.textContent = 'Copied!';
    setTimeout(() => (button.textContent = old), 1600);
  } catch {
    window.prompt('Copy this:', text);
  }
}

function download(filename, blob) {
  const a = el('a', { href: URL.createObjectURL(blob), download: filename });
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
}

function scheduleDates(capsule) {
  const [y, m, d] = capsule.startDate.split('-').map(Number);
  return Array.from({ length: capsule.duration }, (_, i) => new Date(Date.UTC(y, m - 1, d + i)).toISOString().slice(0, 10));
}

/* ---------------- Recipient view ---------------- */

let countdownTimer = null;

function renderNote(day) {
  if (day.locked) {
    const card = el('article', { class: 'cap-note is-locked', 'aria-label': `Day ${day.day}, sealed until ${formatDisplayDate(day.unlockDate)}` });
    card.append(
      el('div', { class: 'cap-seal', 'aria-hidden': 'true' }, '♥'),
      el('p', { class: 'cap-note-date' }, `Day ${day.day} · ${formatDisplayDate(day.unlockDate)}`),
      el('p', {}, 'Sealed envelope'),
      el('p', { class: 'cap-countdown', 'data-unlock': day.unlockDate }, `Opens in ${formatCountdown(msUntilLocalDate(day.unlockDate))}`),
    );
    return card;
  }
  const card = el('article', { class: 'cap-note' });
  card.append(el('p', { class: 'cap-note-date' }, `Day ${day.day} · ${formatDisplayDate(day.unlockDate)}`));
  if (day.title) card.append(el('h2', { class: 'cap-note-title' }, day.title));
  card.append(el('p', { class: 'cap-note-msg' }, day.message));
  if (day.couponText) card.append(el('p', { class: 'cap-coupon' }, `Date-night coupon: ${day.couponText}`));
  if (day.songUrl && /^https:\/\//.test(day.songUrl)) {
    card.append(el('a', { class: 'cap-btn secondary cap-song', href: day.songUrl, target: '_blank', rel: 'noopener noreferrer' }, '♫ Play our song'));
  }
  return card;
}

function tickCountdowns() {
  let reload = false;
  document.querySelectorAll('[data-unlock]').forEach((node) => {
    const ms = msUntilLocalDate(node.getAttribute('data-unlock'));
    if (ms <= 0) reload = true;
    node.textContent = `Opens in ${formatCountdown(ms)}`;
  });
  if (reload) loadRecipient();
}

function renderRecipient(capsule) {
  root.dataset.theme = capsule.theme;
  $('cap-pin').hidden = true;
  $('cap-view').hidden = false;
  $('cap-title').textContent = `Love notes for ${capsule.recipientName}`;
  const opened = capsule.days.filter((d) => !d.locked).length;
  $('cap-sub').textContent = `From ${capsule.senderName} · ${opened} of ${capsule.days.length} opened · one new note each day through Feb 14, 2027`;
  const grid = $('cap-grid');
  grid.replaceChildren(...capsule.days.map(renderNote));
  $('cap-badge').hidden = capsule.isPaid;
  clearInterval(countdownTimer);
  countdownTimer = setInterval(tickCountdowns, 30_000);

  $('cap-ics').onclick = () => {
    const ics = buildIcs({ slug: capsule.slug, url: `${origin}/c/${capsule.slug}`, dates: scheduleDates(capsule), recipientName: capsule.recipientName });
    download(`love-notes-${capsule.slug}.ics`, new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  };
  $('cap-share').onclick = () => drawShareImage(capsule, opened);
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function drawShareImage(capsule, opened) {
  const c = THEME_COLORS[capsule.theme] || THEME_COLORS['classic-cream'];
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.fillStyle = c.paper;
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(90, 300, 900, 1200, 48);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = c.accent;
  ctx.beginPath();
  ctx.arc(540, 300, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.paper;
  ctx.font = 'bold 96px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('♥', 540, 332);
  ctx.fillStyle = c.ink;
  ctx.font = '600 44px -apple-system, Segoe UI, sans-serif';
  ctx.fillText('A LOVE NOTES CAPSULE', 540, 500);
  ctx.font = 'bold 84px Georgia, serif';
  wrapText(ctx, `For ${capsule.recipientName}`, 780).slice(0, 3).forEach((l, i) => ctx.fillText(l, 540, 660 + i * 100));
  ctx.font = '48px Georgia, serif';
  wrapText(ctx, `from ${capsule.senderName}`, 780).slice(0, 2).forEach((l, i) => ctx.fillText(l, 540, 940 + i * 64));
  ctx.font = '600 56px -apple-system, Segoe UI, sans-serif';
  ctx.fillStyle = c.accent;
  ctx.fillText(`${opened} of ${capsule.days.length} notes opened`, 540, 1140);
  ctx.fillStyle = c.ink;
  ctx.font = '44px -apple-system, Segoe UI, sans-serif';
  ctx.fillText('Counting down to Feb 14, 2027', 540, 1230);
  ctx.font = 'bold 52px -apple-system, Segoe UI, sans-serif';
  ctx.fillText(`countelle.com/c/${capsule.slug}`, 540, 1700);
  ctx.font = '40px -apple-system, Segoe UI, sans-serif';
  ctx.fillText('Make one back for them at countelle.com', 540, 1780);
  canvas.toBlob((blob) => blob && download(`love-notes-${capsule.slug}-story.png`, blob), 'image/png');
}

let recipientPin = '';

async function loadRecipient() {
  setStatus('Opening your envelopes…');
  const headers = recipientPin ? { 'X-Capsule-Pin': recipientPin } : {};
  const { status, data } = await api(`/api/capsules/${encodeURIComponent(slug)}?tzOffset=${tzOffset}`, { headers });
  if (status === 200) {
    setStatus('');
    renderRecipient(data);
    return;
  }
  if (status === 401 && data.pinRequired) {
    setStatus('');
    $('cap-pin').hidden = false;
    const err = $('cap-pin-error');
    err.textContent = recipientPin ? 'That PIN did not match. Try again.' : '';
    $('cap-pin-input').focus();
    return;
  }
  if (status === 429) {
    setStatus('');
    $('cap-pin').hidden = false;
    const mins = Math.max(1, Math.ceil((Number(data.retryAfter) || 900) / 60));
    $('cap-pin-error').textContent =
      data.error || `Too many incorrect PINs. Please wait about ${mins} minute${mins === 1 ? '' : 's'} and try again.`;
    recipientPin = '';
    return;
  }
  if (status === 403) {
    setStatus('This capsule is still being prepared. Check back soon!', true);
    return;
  }
  if (status === 404) {
    setStatus('We could not find this capsule. It may have expired or the link may be mistyped.', true);
    return;
  }
  setStatus('Something went wrong loading this capsule. Please refresh.', true);
}

function initRecipient() {
  $('cap-pin-submit').addEventListener('click', () => {
    const v = $('cap-pin-input').value.trim();
    if (!/^\d{4}$/.test(v)) {
      $('cap-pin-error').textContent = 'Enter the 4-digit PIN.';
      return;
    }
    recipientPin = v;
    loadRecipient();
  });
  $('cap-pin-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') $('cap-pin-submit').click();
  });
  loadRecipient();
}

/* ---------------- Manage view ---------------- */

let currentSlug = slug;
let editToken = '';
let capsule = null;
let price = '9.99';

function manageHeaders() {
  return { 'X-Edit-Token': editToken };
}

function readDraft(s) {
  try {
    const raw = localStorage.getItem(draftKey(s));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function noteEditor(dayNo, unlockDate, data, paid) {
  const locked = !paid && dayNo > 3;
  const wrap = el('fieldset', { class: 'cap-card', 'data-day': dayNo });
  wrap.append(el('legend', { class: 'cap-label' }, `Day ${dayNo} · ${formatDisplayDate(unlockDate)}`));
  if (locked) {
    wrap.append(el('p', { class: 'cap-hint' }, 'Unlock the full capsule to write this note.'));
    return wrap;
  }
  const idBase = `n${dayNo}`;
  const f1 = el('div', { class: 'cap-field' });
  f1.append(el('label', { for: `${idBase}-title` }, 'Title (optional)'), el('input', { id: `${idBase}-title`, maxlength: 80, 'data-k': 'title' }));
  const f2 = el('div', { class: 'cap-field' });
  f2.append(el('label', { for: `${idBase}-msg` }, 'Love note (up to 500 characters)'), el('textarea', { id: `${idBase}-msg`, maxlength: 500, 'data-k': 'message' }));
  wrap.append(f1, f2);
  if (paid) {
    const f3 = el('div', { class: 'cap-field' });
    f3.append(el('label', { for: `${idBase}-song` }, 'Spotify or YouTube link (optional)'), el('input', { id: `${idBase}-song`, type: 'url', maxlength: 300, placeholder: 'https://open.spotify.com/…', 'data-k': 'songUrl' }));
    const f4 = el('div', { class: 'cap-field' });
    f4.append(el('label', { for: `${idBase}-coupon` }, 'Date-night coupon (optional)'), el('input', { id: `${idBase}-coupon`, maxlength: 160, 'data-k': 'couponText' }));
    wrap.append(f3, f4);
  }
  for (const input of wrap.querySelectorAll('[data-k]')) {
    const v = data?.[input.dataset.k];
    if (typeof v === 'string') input.value = v;
  }
  return wrap;
}

function collectDays() {
  const days = [];
  document.querySelectorAll('#m-notes fieldset[data-day]').forEach((fs) => {
    const msg = fs.querySelector('[data-k="message"]');
    if (!msg || !msg.value.trim()) return;
    const day = { day: Number(fs.dataset.day), message: msg.value };
    for (const k of ['title', 'songUrl', 'couponText']) {
      const input = fs.querySelector(`[data-k="${k}"]`);
      if (input && input.value.trim()) day[k] = input.value;
    }
    days.push(day);
  });
  return days;
}

function renderNotes(durationOverride) {
  const paid = capsule.isPaid;
  const duration = durationOverride || capsule.duration;
  const existing = new Map(capsule.days.map((d) => [d.day, d]));
  const draft = paid ? readDraft(capsule.slug) : null;
  let restored = false;
  if (draft && Array.isArray(draft.days)) {
    for (const d of draft.days) {
      if (!existing.has(d.day) && d.day <= duration && d.message) {
        existing.set(d.day, d);
        restored = true;
      }
    }
  }
  const dates = scheduleDates({ startDate: { 3: '2027-02-12', 7: '2027-02-08', 14: '2027-02-01' }[duration], duration });
  // Keep notes keyed by day number relative to the new schedule.
  $('m-notes').replaceChildren(...dates.map((iso, i) => noteEditor(i + 1, iso, existing.get(i + 1), paid)));
  $('m-restored').hidden = !restored;
}

function renderManage() {
  root.dataset.theme = capsule.theme;
  const share = `${origin}/c/${capsule.slug}`;
  const manage = `${origin}/c/${capsule.slug}/manage`;
  $('m-auth').hidden = true;
  $('m-editor').hidden = false;
  $('m-share-link').textContent = share;
  $('m-manage-link').textContent = manage;
  $('m-open').setAttribute('href', `/c/${capsule.slug}`);
  $('m-sender').value = capsule.senderName;
  $('m-recipient').value = capsule.recipientName;
  $('m-tier').textContent = capsule.isPaid
    ? 'Full unlock active: all days, all themes, song links, coupons, custom link, PIN, and printable keepsake.'
    : capsule.duration === 3
      ? 'Free 3-day capsule. It is ready to share now.'
      : `Draft ${capsule.duration}-day capsule. Recipients can open it once you unlock the full capsule.`;
  const durationSel = $('m-duration');
  durationSel.value = String(capsule.duration);
  for (const opt of durationSel.options) opt.disabled = !capsule.isPaid && opt.value !== '3' && opt.value !== String(capsule.duration);
  document.querySelectorAll('input[name="m-theme"]').forEach((r) => {
    r.checked = r.value === capsule.theme;
    r.disabled = !capsule.isPaid && r.value !== 'classic-cream' && r.value !== capsule.theme;
  });
  $('m-paid-tools').hidden = !capsule.isPaid;
  $('m-unlock').hidden = capsule.isPaid;
  $('m-print').hidden = !capsule.isPaid;
  $('m-slug').value = capsule.slug;
  $('m-pin-state').textContent = capsule.hasPin ? 'A PIN is set. Recipients must enter it first.' : 'No PIN set.';
  document.querySelectorAll('[data-price]').forEach((n) => (n.textContent = price));
  renderNotes();
  const params = new URLSearchParams(window.location.search);
  $('m-paid-banner').hidden = true;
  if (params.get('paid') === '1' && capsule.isPaid) {
    $('m-paid-banner').hidden = false;
    $('m-banner-manage').textContent = manage;
    $('m-banner-pass').textContent = editToken;
  }
}

async function fetchManage(token) {
  return api(`/api/capsules/${encodeURIComponent(currentSlug)}?tzOffset=${tzOffset}`, { headers: { 'X-Edit-Token': token } });
}

async function confirmPaidWithPolling() {
  for (let i = 0; i < 5 && capsule && !capsule.isPaid; i++) {
    setStatus('Confirming your unlock…');
    await new Promise((r) => setTimeout(r, 2000));
    const { status, data } = await fetchManage(editToken);
    if (status === 200) capsule = data;
  }
  if (capsule && !capsule.isPaid) {
    setStatus('Payment is still being confirmed. This can take a minute — refresh this page shortly.', true);
  } else setStatus('');
  renderManage();
}

async function unlockWith(token) {
  setStatus('Checking your passcode…');
  const { status, data } = await fetchManage(token);
  if (status === 200) {
    editToken = token.trim().toLowerCase();
    capsule = data;
    writeCreds(currentSlug, editToken);
    setStatus('');
    renderManage();
    if (new URLSearchParams(window.location.search).get('paid') === '1' && !capsule.isPaid) confirmPaidWithPolling();
    return true;
  }
  setStatus(
    status === 404
      ? 'We could not find this capsule.'
      : status === 401
        ? 'That passcode did not match this capsule.'
        : status === 429
          ? data.error || 'Too many incorrect passcodes. Please wait 15 minutes and try again.'
          : 'Could not load the capsule. Please try again.',
    true,
  );
  $('m-auth').hidden = status === 404;
  return false;
}

async function saveChanges(extra = {}) {
  const body = {
    senderName: $('m-sender').value,
    recipientName: $('m-recipient').value,
    duration: Number($('m-duration').value),
    theme: document.querySelector('input[name="m-theme"]:checked')?.value || capsule.theme,
    days: collectDays(),
    ...extra,
  };
  if (!body.days.length) {
    setStatus('Write at least one note before saving.', true);
    return;
  }
  setStatus('Saving…');
  const { status, data } = await api(`/api/capsules/${encodeURIComponent(currentSlug)}`, { method: 'PATCH', headers: manageHeaders(), body });
  if (status === 200) {
    if (data.slug !== currentSlug) {
      writeCreds(data.slug, editToken);
      try {
        localStorage.removeItem(storageKey(currentSlug));
      } catch {
        /* ignore */
      }
      currentSlug = data.slug;
      history.replaceState(null, '', `/c/${data.slug}/manage`);
    }
    try {
      localStorage.removeItem(draftKey(capsule.slug));
    } catch {
      /* ignore */
    }
    capsule = { ...capsule, ...data, days: data.days };
    renderManage();
    setStatus('Saved ✓');
    return;
  }
  setStatus(data.error || 'Could not save. Please try again.', true);
}

async function startCheckout() {
  const btn = $('m-unlock-btn');
  btn.disabled = true;
  setStatus('Opening secure checkout…');
  const { status, data } = await api('/api/checkout', { method: 'POST', headers: manageHeaders(), body: { slug: currentSlug } });
  btn.disabled = false;
  if (status === 200 && data.checkoutUrl) {
    window.location.assign(data.checkoutUrl);
    return;
  }
  setStatus(status === 503 ? 'Checkout is temporarily unavailable. Your capsule is saved — please try again shortly.' : data.error || 'Checkout could not start.', true);
}

function buildPrintSheet() {
  const sheet = $('m-print-sheet');
  const days = collectDays();
  const dates = scheduleDates(capsule);
  sheet.replaceChildren(
    ...days.map((d) => {
      const card = el('article', { class: 'print-card' });
      card.append(el('p', { class: 'print-date' }, `Day ${d.day} · ${formatDisplayDate(dates[d.day - 1] || '')}`));
      card.append(el('h3', {}, d.title || `For ${$('m-recipient').value}`));
      card.append(el('p', {}, d.message));
      if (d.couponText) card.append(el('p', {}, `Coupon: ${d.couponText}`));
      card.append(el('p', { class: 'print-date' }, `With love, ${$('m-sender').value}`));
      return card;
    }),
  );
}

async function initManage() {
  const [res] = await Promise.all([
    api('/api/checkout').then((r) => {
      if (r.ok && r.data.price) price = r.data.price;
    }),
  ]);
  void res;
  $('m-auth-submit').addEventListener('click', () => {
    const v = $('m-auth-input').value.trim();
    if (v) unlockWith(v);
  });
  $('m-auth-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') $('m-auth-submit').click();
  });
  $('m-save').addEventListener('click', () => saveChanges());
  $('m-unlock-btn').addEventListener('click', startCheckout);
  $('m-duration').addEventListener('change', () => {
    capsule = { ...capsule, days: collectDays().map((d) => ({ ...d })) };
    renderNotes(Number($('m-duration').value));
  });
  $('m-slug-save').addEventListener('click', () => saveChanges({ customSlug: $('m-slug').value.trim().toLowerCase() }));
  $('m-pin-save').addEventListener('click', () => {
    const v = $('m-pin').value.trim();
    if (!/^\d{4}$/.test(v)) {
      setStatus('PIN must be exactly 4 digits.', true);
      return;
    }
    saveChanges({ pin: v });
  });
  $('m-pin-clear').addEventListener('click', () => saveChanges({ pin: null }));
  $('m-print').addEventListener('click', () => {
    buildPrintSheet();
    window.print();
  });
  for (const [btn, src] of [
    ['m-copy-share', 'm-share-link'],
    ['m-copy-manage', 'm-manage-link'],
    ['m-banner-copy-manage', 'm-banner-manage'],
    ['m-banner-copy-pass', 'm-banner-pass'],
  ]) {
    $(btn).addEventListener('click', (e) => copyText($(src).textContent, e.currentTarget));
  }

  const creds = readCreds(currentSlug);
  if (creds && (await unlockWith(creds.editToken))) return;
  setStatus('');
  $('m-auth').hidden = false;
}

if (page === 'recipient') initRecipient();
else if (page === 'manage') initManage();
