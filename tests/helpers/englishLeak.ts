/**
 * English UI strings that must never appear on FR / ES pages (owner acceptance list + the plan's denylist +
 * every other English control label used by the EN tools). Matched case-sensitively against visible text and
 * user-facing attribute values (placeholder, aria-label, title, alt, value of buttons).
 */
export const ENGLISH_UI_DENYLIST: readonly string[] = [
  'Download Poster',
  'Copy Shareable Link',
  'Warm Wishes',
  'For My Partner',
  'Family & Home',
  'Holiday Humor',
  'Random Preset',
  'Quick personalize',
  'Create Your Own',
  'Step 1',
  'Step 2',
  'Step 3',
  'Step 4',
  'Full Unlock',
  'Auto-Fill',
  'Copy note',
  'Love Notes Ideas and Examples',
  'Sealed envelope',
  'Open my love notes',
  '1-Click Copy All',
  'Email Backup to Myself',
  'Save all changes',
  'Make one back for them',
  'Generate Free Capsule Link',
  'Preview envelopes',
  'Warmest Holiday Wishes',
  'Unlock',
  'Share on WhatsApp',
  'Copy Link',
  'Share Link',
  'Manage Link',
  'Recovery Code',
  'Edit a copy',
  'Download this poster',
  'Tree title',
  'Subtitle',
  'Nine tree lines',
  'Presents under the tree',
  'Keep my order',
  'Auto-sort',
  '(optional)',
  'Your name',
  "Your partner's name",
  'Custom link',
  'Choose how many days',
  'Pick a theme',
  'Names and notes',
  'Date Night',
  'Song Link',
  'Classic Cream',
  'Midnight Gold',
  'Blush Wax',
  'Vintage Rose',
  'Days ·',
  'Free',
  'Sweet',
  'Funny',
  'Long-Distance',
  'Loading…',
  'Passcode',
  'Open editor',
  'Theme',
  'Skip to content',
  "Valentine's Day",
  'Love notes for you',
  'Add Daily Reminder',
  'Add Reminders',
  'Privacy',
  'Terms',
  'Load all 14',
  'Frequently Asked Questions',
];

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

/** Visible text + user-facing attribute values of an HTML fragment (scripts / styles / JSON-LD removed). */
export function userFacingText(html: string): string {
  const noCode = html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ');
  const attrs = [...noCode.matchAll(/\s(?:placeholder|aria-label|title|alt)="([^"]*)"/g)].map((m) => m[1]!);
  const text = noCode.replace(/<[^>]+>/g, ' ');
  return decode([text, ...attrs].join(' \n ')).replace(/\s+/g, ' ');
}

/** Denylisted English strings found in `text` (word-boundary match so "Free" does not hit "Freedom"). */
export function englishLeaks(text: string): string[] {
  return ENGLISH_UI_DENYLIST.filter((w) => {
    const re = new RegExp(`(^|[^A-Za-zÀ-ÿ])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^A-Za-zÀ-ÿ])`);
    return re.test(text);
  });
}
