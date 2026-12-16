/**
 * Shared domain types and constants for the Countelle 2027 Valentine Love Notes Capsule.
 */

export type CapsuleDuration = 3 | 7 | 14;

export type CapsuleTheme = 'classic-cream' | 'midnight-gold' | 'blush-wax' | 'vintage-rose';

export const CAPSULE_DURATIONS: readonly CapsuleDuration[] = [3, 7, 14] as const;

export const CAPSULE_THEMES: readonly CapsuleTheme[] = [
  'classic-cream',
  'midnight-gold',
  'blush-wax',
  'vintage-rose',
] as const;

export const FREE_THEME: CapsuleTheme = 'classic-cream';
export const CAPSULE_EXPIRES_AT = '2027-05-15T00:00:00Z';
export const VALENTINES_2027_ISO = '2027-02-14';
export const MAX_NOTE_LENGTH = 500;
export const MAX_TITLE_LENGTH = 80;
export const MAX_NAME_LENGTH = 60;
export const MAX_COUPON_LENGTH = 160;
export const MAX_SONG_URL_LENGTH = 300;

/**
 * Custom slug rules (paid tier): 3..40 lowercase ASCII alphanumeric + hyphens,
 * no leading/trailing/consecutive hyphens, and not in the reserved-word blacklist.
 */
export const CUSTOM_SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/;

export const RESERVED_SLUGS: ReadonlySet<string> = new Set([
  'admin',
  'api',
  'app',
  'about',
  'auth',
  'authors',
  'billing',
  'capsule',
  'capsules',
  'checkout',
  'contact',
  'countelle',
  'create',
  'demo',
  'disclaimer',
  'edit',
  'example',
  'faq',
  'guides',
  'help',
  'index',
  'login',
  'manage',
  'methodology',
  'new',
  'null',
  'pay',
  'payment',
  'preview',
  'privacy',
  'robots',
  'sample',
  'settings',
  'sitemap',
  'static',
  'status',
  'support',
  'terms',
  'test',
  'undefined',
  'valentine',
  'valentines',
  'webhook',
  'webhooks',
]);

export interface CapsuleDayStored {
  /** 1-based day index (1..duration). */
  day: number;
  /** ISO calendar date YYYY-MM-DD when this note unlocks in recipient's local time. */
  unlockDate: string;
  /** Optional short title/heading (<= 80 chars). */
  title: string;
  /** Main love note body (<= 500 chars). */
  message: string;
  /** Optional paid-tier Spotify or YouTube HTTPS link. */
  songUrl?: string;
  /** Optional paid-tier date-night coupon text. */
  couponText?: string;
}

export interface CapsuleDayLocked {
  day: number;
  unlockDate: string;
  locked: true;
}

export interface CapsuleDayUnlocked extends CapsuleDayStored {
  locked: false;
}

export type CapsuleDayView = CapsuleDayLocked | CapsuleDayUnlocked;

/** Language a capsule was written in; /c/* renders in it. */
export type CapsuleLocale = 'en' | 'fr' | 'es';
export const CAPSULE_LOCALES: readonly CapsuleLocale[] = ['en', 'fr', 'es'];

/** Database row shape matching migrations/0001_create_capsules.sql (+ 0003 locale). */
export interface CapsuleRow {
  slug: string;
  edit_token_hash: string;
  sender_name: string;
  recipient_name: string;
  duration: CapsuleDuration;
  start_date: string;
  theme: CapsuleTheme;
  is_paid: 0 | 1;
  creem_order_id: string | null;
  owner_email: string | null;
  pin_hash: string | null;
  days_json: string;
  created_ip_hash: string | null;
  created_at: string;
  updated_at: string;
  expires_at: string;
  /** Added by 0003_add_capsule_locale.sql (NOT NULL DEFAULT 'en'). */
  locale?: CapsuleLocale;
}

/** POST /api/capsules request payload. */
export interface CreateCapsuleRequest {
  senderName: string;
  recipientName: string;
  duration: CapsuleDuration;
  theme?: CapsuleTheme;
  /** Optional; omitted → 'en'. Anything other than en | fr | es is a 400. */
  locale?: CapsuleLocale;
  days: Array<{
    day: number;
    title?: string;
    message: string;
    songUrl?: string;
    couponText?: string;
  }>;
}

/** POST /api/capsules 201 response payload. */
export interface CreateCapsuleResponse {
  slug: string;
  editToken: string;
  manageUrl: string;
  shareUrl: string;
  duration: CapsuleDuration;
  startDate: string;
  expiresAt: string;
  isPaid: boolean;
  locale: CapsuleLocale;
}

/** GET /api/capsules/:slug 200 response payload (recipient or manage mode). */
export interface GetCapsuleResponse {
  slug: string;
  senderName: string;
  recipientName: string;
  duration: CapsuleDuration;
  startDate: string;
  theme: CapsuleTheme;
  isPaid: boolean;
  hasPin: boolean;
  mode: 'recipient' | 'manage';
  recipientLocalDate: string;
  expiresAt: string;
  locale: CapsuleLocale;
  days: CapsuleDayView[];
}

/** PATCH /api/capsules/:slug request payload (requires X-Edit-Token). */
export interface UpdateCapsuleRequest {
  senderName?: string;
  recipientName?: string;
  duration?: CapsuleDuration;
  theme?: CapsuleTheme;
  customSlug?: string;
  /** 4-digit string to set PIN, or null / "" to remove PIN (paid only). */
  pin?: string | null;
  days?: Array<{
    day: number;
    title?: string;
    message: string;
    songUrl?: string;
    couponText?: string;
  }>;
}

/** PATCH /api/capsules/:slug 200 response payload. */
export interface UpdateCapsuleResponse {
  slug: string;
  manageUrl: string;
  shareUrl: string;
  senderName: string;
  recipientName: string;
  duration: CapsuleDuration;
  startDate: string;
  theme: CapsuleTheme;
  isPaid: boolean;
  hasPin: boolean;
  updatedAt: string;
  locale: CapsuleLocale;
  days: CapsuleDayStored[];
}

/** POST /api/checkout request payload (requires X-Edit-Token). */
export interface CreateCheckoutRequest {
  slug: string;
  email?: string;
}

/** POST /api/checkout 200 response payload. */
export interface CreateCheckoutResponse {
  checkoutUrl: string;
  slug: string;
}
