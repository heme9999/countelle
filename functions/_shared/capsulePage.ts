/**
 * Server-rendered HTML shells for /c/:slug and /c/:slug/manage.
 * - Always `<meta name="robots" content="noindex, nofollow">` (+ X-Robots-Tag header via capsuleHtmlResponse).
 * - Never loads any ad script or ad container.
 * - The only interpolated value is the slug, always passed through escapeHtml().
 */
import { escapeHtml } from '../../src/lib/capsule/escaping';

const THEMES: Array<[string, string]> = [
  ['classic-cream', 'Classic Cream'],
  ['midnight-gold', 'Midnight Gold'],
  ['blush-wax', 'Blush Wax'],
  ['vintage-rose', 'Vintage Rose'],
];

function shell(opts: { title: string; page: 'recipient' | 'manage' | 'missing'; slug: string; body: string }): string {
  const slug = escapeHtml(opts.slug);
  const script = opts.page === 'missing' ? '' : '\n    <script type="module" src="/capsule/capsule-app.js"></script>';
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow">
    <meta name="referrer" content="no-referrer">
    <title>${escapeHtml(opts.title)}</title>
    <link rel="icon" href="/favicon-dark.ico">
    <link rel="stylesheet" href="/capsule/capsule.css">${script}
  </head>
  <body data-page="${opts.page}" data-slug="${slug}" data-theme="classic-cream">
    <a class="cap-skip" href="#main">Skip to content</a>
    <header class="cap-header">
      <a class="cap-brand" href="/">Countelle</a>
      <a href="/valentines-day/">Valentine's Day countdown</a>
    </header>
    <main id="main" class="cap-main">
${opts.body}
    </main>
    <footer class="cap-footer">
      <p>© 2026 Countelle · <a href="/privacy/">Privacy</a> · <a href="/terms/">Terms</a></p>
    </footer>
  </body>
</html>
`;
}

export function renderRecipientPage(slug: string): string {
  return shell({
    title: 'A Love Notes Capsule for you | Countelle',
    page: 'recipient',
    slug,
    body: `      <div id="cap-vday" class="cap-vday" data-target="2027-02-14">
        <span class="cap-vday-label">Valentine's Day 2027 · Sun, Feb 14</span>
        <span id="cap-vday-clock" class="cap-vday-clock" role="timer" aria-live="off">counting down…</span>
      </div>
      <p id="cap-status" class="cap-status" role="status">Opening your envelopes…</p>
      <section id="cap-pin" class="cap-card cap-pin" hidden>
        <h1>This capsule is PIN protected</h1>
        <div class="cap-field">
          <label for="cap-pin-input">Enter the 4-digit PIN from the person who sent it</label>
          <input id="cap-pin-input" inputmode="numeric" autocomplete="off" maxlength="4" pattern="[0-9]{4}">
        </div>
        <p id="cap-pin-error" class="cap-error" role="alert"></p>
        <button id="cap-pin-submit" class="cap-btn" type="button">Open my love notes</button>
      </section>
      <section id="cap-view" hidden>
        <p class="cap-eyebrow">A Valentine's Day 2027 Love Notes Capsule</p>
        <h1 id="cap-title">Love notes for you</h1>
        <p id="cap-sub" class="cap-sub"></p>
        <div id="cap-grid" class="cap-grid"></div>
        <div class="cap-actions">
          <button id="cap-ics" class="cap-btn secondary" type="button">Add Daily Reminder (.ics)</button>
          <button id="cap-share" class="cap-btn secondary" type="button">Save 9:16 share image</button>
        </div>
        <p id="cap-badge" class="cap-badge" hidden>Made with Countelle's free Love Notes Capsule.</p>
      </section>
      <a class="cap-btn cap-sticky" href="/valentine-love-notes/">Make one back for them →</a>`,
  });
}

export function renderManagePage(slug: string): string {
  const themeRadios = THEMES.map(
    ([value, label]) =>
      `<label><input type="radio" name="m-theme" value="${value}"> ${label}</label>`,
  ).join('\n            ');
  return shell({
    title: 'Manage your Love Notes Capsule | Countelle',
    page: 'manage',
    slug,
    body: `      <p class="cap-eyebrow">Creator page · keep this private</p>
      <h1>Manage your Love Notes Capsule</h1>
      <p id="cap-status" class="cap-status" role="status">Loading…</p>
      <section id="m-paid-banner" class="cap-card cap-banner" hidden>
        <h2>Thank you — your capsule is unlocked!</h2>
        <p><strong>Save your Manage Link and 3-Word Recovery Code below now.</strong> Countelle has no accounts and cannot recover them for you.</p>
      </section>
      <section id="m-auth" class="cap-card" hidden>
        <h2>Enter your passcode</h2>
        <p class="cap-hint">Opening this page on a new device? Type the three-word passcode you saved when you created the capsule (for example rose-moon-42).</p>
        <div class="cap-field">
          <label for="m-auth-input">Passcode</label>
          <input id="m-auth-input" autocomplete="off" autocapitalize="off" spellcheck="false">
        </div>
        <button id="m-auth-submit" class="cap-btn" type="button">Open editor</button>
      </section>
      <section id="m-editor" hidden>
        <div id="m-keys" class="cap-card cap-keys">
          <h2>Your capsule links</h2>
          <p id="m-tier"></p>
          <p class="cap-label">Share Link <span class="cap-hint">— send this to your partner</span></p>
          <div class="cap-copy"><code id="m-share-link"></code></div>
          <div class="cap-actions cap-actions-tight">
            <button id="m-copy-share" class="cap-btn secondary" type="button">Copy Link</button>
            <button id="m-native-share" class="cap-btn secondary" type="button" hidden>Share…</button>
            <a id="m-whatsapp" class="cap-btn secondary" href="https://wa.me/" target="_blank" rel="noopener noreferrer">WhatsApp</a>
            <a id="m-sms" class="cap-btn secondary" href="sms:">SMS</a>
            <button id="m-ics" class="cap-btn secondary" type="button">Add Reminders (.ics)</button>
            <a id="m-open" class="cap-btn secondary" href="/valentine-love-notes/">Open</a>
          </div>
          <p class="cap-label">Manage Link <span class="cap-hint">— private, for you only</span></p>
          <div class="cap-copy"><code id="m-manage-link"></code></div>
          <p class="cap-label">3-Word Recovery Code <span class="cap-hint">— your passcode for editing on any device</span></p>
          <div class="cap-copy"><code id="m-recovery" class="cap-recovery"></code></div>
          <div class="cap-actions cap-actions-tight">
            <button id="m-copy-all" class="cap-btn" type="button">1-Click Copy All</button>
            <a id="m-email-backup" class="cap-btn secondary" href="mailto:">Email Backup to Myself</a>
          </div>
        </div>
        <div id="m-unlock" class="cap-card">
          <h2>Unlock the full capsule</h2>
          <p>One-time $<span data-price>9.99</span>: 7 or 14 days, all four themes with no badge, Spotify/YouTube links, date-night coupons, a custom link, an optional PIN, and a printable keepsake. No subscription.</p>
          <button id="m-unlock-btn" class="cap-btn" type="button">Unlock full capsule — $<span data-price>9.99</span></button>
        </div>
        <div class="cap-card">
          <div class="cap-row">
            <div class="cap-field"><label for="m-sender">From</label><input id="m-sender" maxlength="60"></div>
            <div class="cap-field"><label for="m-recipient">To</label><input id="m-recipient" maxlength="60"></div>
          </div>
          <div class="cap-field">
            <label for="m-duration">Capsule length</label>
            <select id="m-duration">
              <option value="3">3 days (Feb 12–14, 2027)</option>
              <option value="7">7 days (Feb 8–14, 2027)</option>
              <option value="14">14 days (Feb 1–14, 2027)</option>
            </select>
          </div>
          <p class="cap-label">Theme</p>
          <div class="cap-themes">
            ${themeRadios}
          </div>
        </div>
        <p id="m-restored" class="cap-card" hidden>We restored the notes you drafted before checkout. Review them and press Save.</p>
        <div id="m-notes"></div>
        <div id="m-paid-tools" class="cap-card" hidden>
          <h2>Custom link and PIN</h2>
          <div class="cap-field">
            <label for="m-slug">Custom link: countelle.com/c/…</label>
            <input id="m-slug" maxlength="40" autocapitalize="off" spellcheck="false">
            <p class="cap-hint">3–40 lowercase letters, numbers, or hyphens.</p>
          </div>
          <button id="m-slug-save" class="cap-btn secondary" type="button">Save custom link</button>
          <div class="cap-field cap-pin">
            <label for="m-pin">4-digit PIN for your recipient</label>
            <input id="m-pin" inputmode="numeric" maxlength="4" autocomplete="off">
            <p id="m-pin-state" class="cap-hint"></p>
          </div>
          <div class="cap-actions">
            <button id="m-pin-save" class="cap-btn secondary" type="button">Set PIN</button>
            <button id="m-pin-clear" class="cap-btn secondary" type="button">Remove PIN</button>
          </div>
        </div>
        <div class="cap-actions">
          <button id="m-save" class="cap-btn" type="button">Save all changes</button>
          <button id="m-print" class="cap-btn secondary" type="button" hidden>Print / Save keepsake PDF</button>
        </div>
      </section>
      <section id="m-print-sheet" class="print-sheet" aria-hidden="true"></section>`,
  });
}

export function renderMissingPage(): string {
  return shell({
    title: 'Capsule not found | Countelle',
    page: 'missing',
    slug: '',
    body: `      <h1>We could not find this capsule</h1>
      <p>The link may be mistyped, or the capsule may have expired. Love Notes Capsules are deleted after May 15, 2027.</p>
      <p><a class="cap-btn" href="/valentine-love-notes/">Create a Love Notes Capsule</a></p>`,
  });
}
