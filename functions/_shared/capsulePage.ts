/**
 * Server-rendered HTML shells for /c/:slug and /c/:slug/manage, in the capsule's language (D1 `locale`).
 * - Always `<meta name="robots" content="noindex, nofollow">` (+ X-Robots-Tag header via capsuleHtmlResponse).
 * - Never loads any ad script or ad container.
 * - Interpolated values: the slug (escapeHtml) and fixed copy from public/capsule/capsule-i18n.js (also escaped).
 */
import { escapeHtml } from '../../src/lib/capsule/escaping';
import { capsuleUi, formatPrice, pickLocale } from '../../public/capsule/capsule-i18n.js';
import type { CapsuleLocale } from '../../src/lib/capsule/types';

const THEME_KEYS = ['classic-cream', 'midnight-gold', 'blush-wax', 'vintage-rose'] as const;
// Fixed copy only (never user input). Attributes are double-quoted, so & < > " are the characters to escape;
// apostrophes stay literal so the English shell is byte-identical to before.
const e = (v: string) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

type Ui = ReturnType<typeof capsuleUi>;

function shell(opts: { title: string; page: 'recipient' | 'manage' | 'missing'; slug: string; body: string; locale: CapsuleLocale }): string {
  const ui: Ui = capsuleUi(opts.locale);
  const slug = escapeHtml(opts.slug);
  const script = opts.page === 'missing' ? '' : '\n    <script type="module" src="/capsule/capsule-app.js"></script>';
  return `<!doctype html>
<html lang="${opts.locale}">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow">
    <meta name="referrer" content="no-referrer">
    <title>${e(opts.title)}</title>
    <link rel="icon" href="/favicon-dark.ico">
    <link rel="stylesheet" href="/capsule/capsule.css">${script}
  </head>
  <body data-page="${opts.page}" data-slug="${slug}" data-locale="${opts.locale}" data-theme="classic-cream">
    <a class="cap-skip" href="#main">${e(ui.shell.skip)}</a>
    <header class="cap-header">
      <a class="cap-brand" href="${opts.locale === 'en' ? '/' : `/${opts.locale}/`}">Countelle</a>
      <a href="${e(ui.shell.countdownHref)}">${e(ui.shell.countdownLink)}</a>
    </header>
    <main id="main" class="cap-main">
<!--email_off-->
${opts.body}
<!--/email_off-->
    </main>
    <footer class="cap-footer">
      <p>© ${new Date().getUTCFullYear()} Countelle · <a href="${e(ui.shell.privacyHref)}">${e(ui.shell.privacy)}</a> · <a href="/terms/">${e(ui.shell.terms)}</a></p>
    </footer>
  </body>
</html>
`;
}

/** "One-time ${price}: …" with the amount in a live-updated <span data-price>. */
function priced(template: string, locale: CapsuleLocale = 'en', price = '9.99'): string {
  return template
    .split('{price}')
    .map((part) => e(part))
    .join(`<span data-price>${e(formatPrice(price, locale))}</span>`);
}

export function renderRecipientPage(slug: string, locale: CapsuleLocale = 'en'): string {
  const loc = pickLocale(locale) as CapsuleLocale;
  const ui: Ui = capsuleUi(loc);
  const r = ui.recipient;
  return shell({
    title: ui.titles.recipient,
    page: 'recipient',
    slug,
    locale: loc,
    body: `      <div id="cap-vday" class="cap-vday" data-target="2027-02-14">
        <span class="cap-vday-label">${e(r.vdayLabel)}</span>
        <span id="cap-vday-clock" class="cap-vday-clock" role="timer" aria-live="off">${e(r.counting)}</span>
      </div>
      <p id="cap-status" class="cap-status" role="status">${e(r.opening)}</p>
      <section id="cap-pin" class="cap-card cap-pin" hidden>
        <h1>${e(r.pinTitle)}</h1>
        <div class="cap-field">
          <label for="cap-pin-input">${e(r.pinLabel)}</label>
          <input id="cap-pin-input" inputmode="numeric" autocomplete="off" maxlength="4" pattern="[0-9]{4}">
        </div>
        <p id="cap-pin-error" class="cap-error" role="alert"></p>
        <button id="cap-pin-submit" class="cap-btn" type="button">${e(r.pinSubmit)}</button>
      </section>
      <section id="cap-fallback" class="cap-card cap-fallback" hidden>
        <h1 id="cap-fallback-title">${e(ui.rt.fbErrorTitle)}</h1>
        <p id="cap-fallback-body">${e(ui.rt.fbErrorBody)}</p>
        <div class="cap-actions" id="cap-fallback-actions"></div>
      </section>
      <section id="cap-view" hidden>
        <p class="cap-eyebrow">${e(r.eyebrow)}</p>
        <h1 id="cap-title">${e(r.defaultTitle)}</h1>
        <p id="cap-sub" class="cap-sub"></p>
        <div id="cap-grid" class="cap-grid"></div>
        <div class="cap-actions">
          <button id="cap-ics" class="cap-btn secondary" type="button">${e(r.ics)}</button>
          <button id="cap-share" class="cap-btn secondary" type="button">${e(r.shareImage)}</button>
        </div>
        <p id="cap-badge" class="cap-badge" hidden>${e(r.badge)}</p>
      </section>
      <a class="cap-btn cap-sticky" href="${e(ui.shell.creatorHref)}">${e(r.sticky)}</a>`,
  });
}

export function renderManagePage(slug: string, locale: CapsuleLocale = 'en'): string {
  const loc = pickLocale(locale) as CapsuleLocale;
  const ui: Ui = capsuleUi(loc);
  const m = ui.manage;
  const themeRadios = THEME_KEYS.map(
    (value) => `<label><input type="radio" name="m-theme" value="${value}"> ${e(ui.themes[value])}</label>`,
  ).join('\n            ');
  return shell({
    title: ui.titles.manage,
    page: 'manage',
    slug,
    locale: loc,
    body: `      <p class="cap-eyebrow">${e(m.eyebrow)}</p>
      <h1>${e(m.h1)}</h1>
      <p id="cap-status" class="cap-status" role="status">${e(m.loading)}</p>
      <section id="m-paid-banner" class="cap-card cap-banner" hidden>
        <h2>${e(m.paidTitle)}</h2>
        <p><strong>${e(m.paidStrong)}</strong> ${e(m.paidRest)}</p>
      </section>
      <section id="m-confirming" class="cap-card cap-banner" hidden>
        <h2>${e(m.confirmTitle)}</h2>
        <p id="m-confirming-text">${e(m.confirmBody)}</p>
        <div class="cap-actions cap-actions-tight">
          <button id="m-recheck" class="cap-btn" type="button" hidden>${e(m.recheck)}</button>
          <a id="m-help-mail" class="cap-btn secondary" href="mailto:contact@countelle.com" hidden>${e(m.helpMail)}</a>
          <button id="m-back-checkout" class="cap-btn secondary" type="button" hidden>${e(m.backToCheckout)}</button>
        </div>
      </section>
      <section id="m-auth" class="cap-card" hidden>
        <h2>${e(m.authTitle)}</h2>
        <p class="cap-hint">${e(m.authHint)}</p>
        <div class="cap-field">
          <label for="m-auth-input">${e(m.authLabel)}</label>
          <input id="m-auth-input" autocomplete="off" autocapitalize="off" spellcheck="false">
        </div>
        <button id="m-auth-submit" class="cap-btn" type="button">${e(m.authSubmit)}</button>
      </section>
      <section id="m-editor" hidden>
        <div id="m-keys" class="cap-card cap-keys">
          <h2>${e(m.keysTitle)}</h2>
          <p id="m-tier"></p>
          <p class="cap-label">${e(m.shareLink)} <span class="cap-hint">${e(m.shareLinkHint)}</span></p>
          <div class="cap-copy"><code id="m-share-link"></code></div>
          <div class="cap-actions cap-actions-tight">
            <button id="m-copy-share" class="cap-btn secondary" type="button">${e(m.copyLink)}</button>
            <button id="m-native-share" class="cap-btn secondary" type="button" hidden>${e(m.nativeShare)}</button>
            <a id="m-whatsapp" class="cap-btn secondary" href="https://wa.me/" target="_blank" rel="noopener noreferrer">${e(m.whatsapp)}</a>
            <a id="m-sms" class="cap-btn secondary" href="sms:">${e(m.sms)}</a>
            <button id="m-ics" class="cap-btn secondary" type="button">${e(m.reminders)}</button>
            <a id="m-open" class="cap-btn secondary" href="${e(ui.shell.creatorHref)}">${e(m.open)}</a>
          </div>
          <p class="cap-label">${e(m.manageLink)} <span class="cap-hint">${e(m.manageLinkHint)}</span></p>
          <div class="cap-copy"><code id="m-manage-link"></code></div>
          <p class="cap-label">${e(m.recovery)} <span class="cap-hint">${e(m.recoveryHint)}</span></p>
          <div class="cap-copy"><code id="m-recovery" class="cap-recovery"></code></div>
          <div class="cap-actions cap-actions-tight">
            <button id="m-copy-all" class="cap-btn" type="button">${e(m.copyAll)}</button>
            <a id="m-email-backup" class="cap-btn secondary" href="mailto:">${e(m.emailBackup)}</a>
          </div>
        </div>
        <div id="m-unlock" class="cap-card">
          <h2>${e(m.unlockTitle)}</h2>
          <p>${priced(m.unlockText, loc)}</p>
          <button id="m-unlock-btn" class="cap-btn" type="button">${priced(m.unlockButton, loc)}</button>
        </div>
        <div class="cap-card">
          <div class="cap-row">
            <div class="cap-field"><label for="m-sender">${e(m.from)}</label><input id="m-sender" maxlength="60"></div>
            <div class="cap-field"><label for="m-recipient">${e(m.to)}</label><input id="m-recipient" maxlength="60"></div>
          </div>
          <div class="cap-field">
            <label for="m-duration">${e(m.length)}</label>
            <select id="m-duration">
              <option value="3">${e(m.length3)}</option>
              <option value="7">${e(m.length7)}</option>
              <option value="14">${e(m.length14)}</option>
            </select>
          </div>
          <p class="cap-label">${e(m.theme)}</p>
          <div class="cap-themes">
            ${themeRadios}
          </div>
        </div>
        <p id="m-restored" class="cap-card" hidden>${e(m.restored)}</p>
        <div id="m-notes"></div>
        <div id="m-paid-tools" class="cap-card" hidden>
          <h2>${e(m.paidToolsTitle)}</h2>
          <div class="cap-field">
            <label for="m-slug">${e(m.slugLabel)}</label>
            <input id="m-slug" maxlength="40" autocapitalize="off" spellcheck="false">
            <p class="cap-hint">${e(m.slugHint)}</p>
          </div>
          <button id="m-slug-save" class="cap-btn secondary" type="button">${e(m.slugSave)}</button>
          <div class="cap-field cap-pin">
            <label for="m-pin">${e(m.pinLabel)}</label>
            <input id="m-pin" inputmode="numeric" maxlength="4" autocomplete="off">
            <p id="m-pin-state" class="cap-hint"></p>
          </div>
          <div class="cap-actions">
            <button id="m-pin-save" class="cap-btn secondary" type="button">${e(m.pinSet)}</button>
            <button id="m-pin-clear" class="cap-btn secondary" type="button">${e(m.pinClear)}</button>
          </div>
        </div>
        <div class="cap-actions">
          <button id="m-save" class="cap-btn" type="button">${e(m.save)}</button>
          <button id="m-print" class="cap-btn secondary" type="button" hidden>${e(m.print)}</button>
        </div>
      </section>
      <section id="m-print-sheet" class="print-sheet" aria-hidden="true"></section>`,
  });
}

export function renderMissingPage(locale: CapsuleLocale = 'en'): string {
  const loc = pickLocale(locale) as CapsuleLocale;
  const ui: Ui = capsuleUi(loc);
  return shell({
    title: ui.titles.missing,
    page: 'missing',
    slug: '',
    locale: loc,
    body: `      <h1>${e(ui.missing.h1)}</h1>
      <p>${e(ui.missing.text)}</p>
      <p><a class="cap-btn" href="${e(ui.shell.creatorHref)}">${e(ui.missing.cta)}</a></p>`,
  });
}
