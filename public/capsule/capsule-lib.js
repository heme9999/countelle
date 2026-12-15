// Pure helpers shared by /c/:slug and /c/:slug/manage (also imported by Vitest).

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** "2027-02-12" -> "Fri, Feb 12" (calendar date, no time zone shift). */
export function formatDisplayDate(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return `${WEEKDAYS[date.getUTCDay()]}, ${MONTHS[m - 1]} ${d}`;
}

/** Milliseconds from `now` until local midnight at the start of `iso` (YYYY-MM-DD) in the viewer's zone. */
export function msUntilLocalDate(iso, now = new Date()) {
  const [y, m, d] = String(iso).split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0).getTime() - now.getTime();
}

/** 93784000 -> "1d 2h 3m" (never negative). */
export function formatCountdown(ms) {
  const total = Math.max(0, Math.floor(ms / 60000));
  const days = Math.floor(total / 1440);
  const hours = Math.floor((total % 1440) / 60);
  const minutes = total % 60;
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${Math.max(minutes, ms > 0 ? 1 : 0)}m`;
}

function icsEscape(text) {
  return String(text).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

function foldLine(line) {
  const out = [];
  let rest = line;
  while (rest.length > 74) {
    out.push(rest.slice(0, 74));
    rest = ' ' + rest.slice(74);
  }
  out.push(rest);
  return out.join('\r\n');
}

/**
 * RFC 5545 calendar with one 09:00 floating-local-time event (and alarm) per unlock date.
 * @param {{ slug: string, url: string, dates: string[], recipientName?: string, now?: Date }} opts
 */
export function buildIcs({ slug, url, dates, recipientName, now = new Date() }) {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const who = recipientName ? ` for ${recipientName}` : '';
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Countelle//Love Notes Capsule//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  dates.forEach((iso, i) => {
    const ymd = String(iso).replace(/-/g, '');
    lines.push(
      'BEGIN:VEVENT',
      `UID:${slug}-day${i + 1}@countelle.com`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${ymd}T090000`,
      `DTEND:${ymd}T091500`,
      `SUMMARY:${icsEscape(`Love note ${i + 1} of ${dates.length}${who} is ready`)}`,
      `DESCRIPTION:${icsEscape(`Open today's love note: ${url}`)}`,
      `URL:${url}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${icsEscape("Today's love note is ready")}`,
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT',
    );
  });
  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join('\r\n') + '\r\n';
}

/** Creates an element with escaped text content only (never parsed as HTML). */
export function el(tag, attrs = {}, text) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') node.className = v;
    else node.setAttribute(k, v === true ? '' : String(v));
  }
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

export const THEME_LABELS = {
  'classic-cream': 'Classic Cream',
  'midnight-gold': 'Midnight Gold',
  'blush-wax': 'Blush Wax',
  'vintage-rose': 'Vintage Rose',
};

export const THEME_COLORS = {
  'classic-cream': { bg: '#fbf5ea', paper: '#fffdf8', ink: '#3b2a20', accent: '#b8324b' },
  'midnight-gold': { bg: '#0f1424', paper: '#182039', ink: '#f4ead2', accent: '#d8b45a' },
  'blush-wax': { bg: '#fbe9ec', paper: '#fff7f8', ink: '#4a2330', accent: '#c2185b' },
  'vintage-rose': { bg: '#efe4dc', paper: '#f8f1ea', ink: '#3f2d2a', accent: '#8e4b55' },
};

export function storageKey(slug) {
  return `countelle_capsule_${slug}`;
}

export function draftKey(slug) {
  return `countelle_draft_${slug}`;
}

export const VALENTINES_2027 = '2027-02-14';

/** 3723000 -> "01:02:03"; 90061000 -> "1d 01:01:01" (never negative). */
export function formatClock(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86400);
  const pad = (n) => String(n).padStart(2, '0');
  const hms = `${pad(Math.floor((total % 86400) / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
  return days > 0 ? `${days}d ${hms}` : hms;
}

/** Recipient-facing invitation text used by Copy Link / Share / WhatsApp / SMS. */
export function shareMessage({ shareUrl, recipientName }) {
  const to = recipientName ? `${recipientName}, ` : '';
  return `${to}I made you a Valentine's Day love notes capsule. A new note unlocks each day until Feb 14: ${shareUrl}`;
}

/** "1-Click Copy All": the two things the creator must never lose. */
export function copyAllText({ manageUrl, recoveryCode }) {
  return `Countelle Love Notes Capsule\nManage link: ${manageUrl}\n3-word recovery code: ${recoveryCode}`;
}

/** Prefilled mailto: (no address, the creator fills in their own) with every link and the recovery code. */
export function backupMailto({ shareUrl, manageUrl, recoveryCode }) {
  const subject = 'My Countelle Love Notes Capsule (backup)';
  const body = [
    'Keep this email. Countelle has no accounts, so these are the only way back into your capsule.',
    '',
    `Share link (for your partner): ${shareUrl}`,
    `Manage link (private): ${manageUrl}`,
    `3-word recovery code: ${recoveryCode}`,
    '',
    'Capsules are deleted automatically after May 15, 2027.',
  ].join('\n');
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function whatsappUrl(text) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function smsUrl(text) {
  return `sms:?&body=${encodeURIComponent(text)}`;
}

/** Calendar dates for a 3/7/14-day capsule ending Sun, Feb 14, 2027. */
export function capsuleDates(duration) {
  const days = duration === 7 || duration === 14 ? duration : 3;
  return Array.from({ length: days }, (_, i) => `2027-02-${String(15 - days + i).padStart(2, '0')}`);
}
