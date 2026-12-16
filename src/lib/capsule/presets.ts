/**
 * Love note preset libraries (14 notes each), shared by /valentine-love-notes/ (Auto-Fill)
 * and /14-days-of-love-notes/ (template library). Note N of 14 is written for Feb N, 2027.
 * 3-day (Fri Feb 12 – Sun Feb 14, Valentine's weekend) and 7-day (Mon Feb 8 – Sun Feb 14) capsules get
 * their own sets with no 14-day wording ("fourteen", "halfway", …), built from the last notes of each list.
 */
import type { CapsuleDuration, CapsuleLocale } from './types';
import { ES_CATEGORIES, FR_CATEGORIES, type LocalizedCategory } from './presets.i18n';

export type PresetKey = 'sweet' | 'funny' | 'long-distance' | 'coupons';

export interface PresetNote {
  title: string;
  message: string;
}

export interface PresetCategory {
  key: PresetKey;
  label: string;
  blurb: string;
  notes: PresetNote[];
}

export const PRESET_CATEGORIES: PresetCategory[] = [
  {
    key: 'sweet',
    label: 'Sweet',
    blurb: 'Warm, sincere notes that remember small moments and say the things that are easy to leave unsaid.',
    notes: [
      { title: 'The first envelope', message: 'Fourteen days, fourteen little reasons. This is the first one: you make ordinary days feel like something worth remembering.' },
      { title: 'Your laugh', message: 'I could pick your laugh out of a crowded room. It is still my favorite sound, and I still try to cause it on purpose.' },
      { title: 'Small things', message: 'Thank you for the small things you think nobody notices — the refilled glass, the saved last bite, the text that says "home safe?" I notice. Every time.' },
      { title: 'The day we met', message: 'I still think about the first time we talked. I had no idea that conversation was the beginning of my favorite story.' },
      { title: 'Safe place', message: 'When the world gets loud, you are the quiet I come back to. Thank you for being my safe place.' },
      { title: 'Proud of you', message: 'I do not say it enough: I am proud of you. The way you keep going, keep trying, and keep being kind is something I admire every day.' },
      { title: 'Mornings', message: 'Some of my favorite memories are not big moments at all. They are sleepy mornings, coffee going cold, and you telling me about your dreams.' },
      { title: 'Halfway', message: 'Halfway to Valentine\'s Day, and I already know I will run out of envelopes before I run out of things I love about you.' },
      { title: 'Your hands', message: 'I love the way you hold my hand without thinking about it, like it is the most natural thing in the world. It is.' },
      { title: 'Growing together', message: 'We are not the same people we were when we started, and I love that. I love who we are becoming together.' },
      { title: 'A promise', message: 'Here is a promise for this year: I will listen better, hug longer, and remind you more often how much you matter to me.' },
      { title: 'Home', message: 'Home used to be a place. Now it is wherever you are sitting, talking too fast about something you love.' },
      { title: 'Almost there', message: 'One more sleep. Tomorrow is our day, but honestly, every day with you already feels a little like Valentine\'s Day.' },
      { title: 'Happy Valentine\'s Day', message: 'Happy Valentine\'s Day, my love. Fourteen notes could never hold all of it, so here is the short version: it is you. It has always been you.' },
    ],
  },
  {
    key: 'funny',
    label: 'Funny',
    blurb: 'Playful notes for partners who show love through teasing, inside jokes, and stealing the blanket.',
    notes: [
      { title: 'Warning', message: 'Warning: for the next fourteen days you will receive mandatory compliments. Resistance is futile. Please hydrate.' },
      { title: 'Blanket report', message: 'Official blanket report: you stole it 4 times last night. I have decided to love you anyway. This note is legally binding.' },
      { title: 'Snack sharing', message: 'I would share my last fry with you. I would complain about it, loudly, but I would share it. That is how you know it is real.' },
      { title: 'Top ranking', message: 'Breaking news: you have once again been ranked #1 on my list of people I would like to be stuck in an elevator with.' },
      { title: 'Snooze button', message: 'I love you more than you love pressing snooze. And that is a LOT of love.' },
      { title: 'Group chat', message: 'If our love were a group chat, it would be just you and me sending memes at 1 a.m. and calling it quality time.' },
      { title: 'Weird together', message: 'Thank you for being exactly the right amount of weird. Normal people would not understand our jokes, and that is their loss.' },
      { title: 'Halfway mark', message: 'Halfway mark! You have survived seven notes of affection. Only seven more to go. Stay strong, champ.' },
      { title: 'Remote control', message: 'You are the only person I would hand the remote to without a fight. Do not make me regret this public statement.' },
      { title: 'Plant parent', message: 'I would trust you with my houseplants, my phone password, and the last slice of pizza. In that order of difficulty.' },
      { title: 'Dance moves', message: 'Your dance moves are questionable, and I would not change a single one. Kitchen dance party later? Bring the bad moves.' },
      { title: 'Snoring', message: 'I love you even when you snore like a tiny tractor. Especially then, actually. It means you are right here.' },
      { title: 'Countdown', message: 'One day left. I have been practicing my surprised face for tomorrow. It still needs work. Please act impressed.' },
      { title: 'Happy Valentine\'s Day', message: 'Happy Valentine\'s Day to my favorite human, my snack-sharing partner, and the one person who laughs at all my jokes. Mostly.' },
    ],
  },
  {
    key: 'long-distance',
    label: 'Long-Distance',
    blurb: 'Notes for couples separated by miles or time zones — about missing each other and counting down to the next visit.',
    notes: [
      { title: 'Across the miles', message: 'The miles between us are real, but so is this: every day starts with me wondering what you are doing right now.' },
      { title: 'Time zones', message: 'Somewhere in your time zone it is a different hour, but I am thinking about you in all of them.' },
      { title: 'Our calls', message: 'Thank you for every late-night call, every "one more minute," and every time you fell asleep mid-sentence. I treasure all of it.' },
      { title: 'Same moon', message: 'Tonight, look up. We are under the same sky, and that makes the distance feel a little smaller.' },
      { title: 'Little rituals', message: 'Good-morning texts, good-night voice notes, sending each other songs — our little rituals are how I know we are a team.' },
      { title: 'Worth it', message: 'People ask if the distance is hard. It is. And you are worth every single mile of it.' },
      { title: 'Next visit', message: 'I keep a list of things we will do when we are together again. It is getting long. We are going to need a bigger visit.' },
      { title: 'Halfway', message: 'Halfway to Valentine\'s Day. Halfway closer to the next hug. I am counting both.' },
      { title: 'Your voice', message: 'Some days your voice on the phone is the best part of my day. Thank you for always picking up.' },
      { title: 'Patience', message: 'Thank you for being patient with spotty Wi-Fi, missed calls, and my terrible time-zone math. You make the hard parts easier.' },
      { title: 'Packed with love', message: 'If I could fit in an envelope, I would have mailed myself to you weeks ago. This note will have to do for now.' },
      { title: 'One day', message: 'One day we will not need countdowns or calendars to see each other. Until then, I will keep counting.' },
      { title: 'Almost', message: 'Tomorrow is Valentine\'s Day. The distance does not change how much I love you — it only shows me how strong we are.' },
      { title: 'Happy Valentine\'s Day', message: 'Happy Valentine\'s Day from far away and very close at the same time. You have my whole heart, no matter the miles.' },
    ],
  },
  {
    key: 'coupons',
    label: 'Date Night Coupons',
    blurb: 'Each note is a small, redeemable promise — a date idea, a favor, or a cozy night in — to enjoy together.',
    notes: [
      { title: 'Breakfast in bed', message: 'Redeem this note for breakfast in bed on the morning of your choice. Pancakes, coffee, and zero dishes for you.' },
      { title: 'Movie night', message: 'Good for one movie night where you pick the film, I make the popcorn, and I do not check my phone once.' },
      { title: 'Stargazing', message: 'Good for one evening of stargazing: blankets, hot drinks, and a sky full of things to wish on.' },
      { title: 'Cook-off', message: 'Good for one home cook-off. We each make a dish, we both judge, and we both win because we eat it all.' },
      { title: 'Massage', message: 'Good for one 20-minute shoulder rub, no questions asked and no time limit arguments.' },
      { title: 'Walk and talk', message: 'Good for one long walk anywhere you like. Phones in pockets, just us and whatever we feel like talking about.' },
      { title: 'Chore pass', message: 'Good for one chore of your choice, done by me, cheerfully. Well, mostly cheerfully.' },
      { title: 'Recreate a date', message: 'Good for one recreated first date. Same place if we can, same nerves if we can manage, much better ending.' },
      { title: 'Board games', message: 'Good for one board game night. Loser makes dessert. I am warning you now: I plan to win.' },
      { title: 'Picnic', message: 'Good for one picnic — in a park if it is warm, on the living room floor if it is not.' },
      { title: 'Yes day', message: 'Good for one small "yes" afternoon: you suggest the plan, I say yes (within reason and budget).' },
      { title: 'Playlist', message: 'Good for one playlist made just for you, plus a slow dance to the last song in the kitchen.' },
      { title: 'Sleep in', message: 'Good for one morning of sleeping in while I handle everything else. Snooze as long as you like.' },
      { title: 'Valentine\'s date', message: 'Happy Valentine\'s Day! This last note is good for one date night planned entirely by me. Dress code: you, smiling.' },
    ],
  },
];

type ShortSets = { 3: PresetNote[]; 7: PresetNote[] };

/** Shorter sets: the last 3 / 7 notes of each list, with any note that only makes sense in a 14-day countdown rewritten. */
function shortSets(key: PresetKey, week: Record<number, PresetNote>, weekend: Record<number, PresetNote>): ShortSets {
  const notes = PRESET_CATEGORIES.find((c) => c.key === key)!.notes;
  const pick = (count: number, overrides: Record<number, PresetNote>) =>
    notes.slice(notes.length - count).map((n, i) => overrides[i] ?? n);
  return { 3: pick(3, weekend), 7: pick(7, week) };
}

const SWEET_FINALE: PresetNote = {
  title: 'Happy Valentine\'s Day',
  message: 'Happy Valentine\'s Day, my love. No note could ever hold all of it, so here is the short version: it is you. It has always been you.',
};

const SHORT_SETS: Record<PresetKey, ShortSets> = {
  sweet: shortSets(
    'sweet',
    {
      0: { title: 'One week to go', message: 'One week until Valentine\'s Day, and this is the first envelope. I already know I will run out of envelopes before I run out of things I love about you.' },
      6: SWEET_FINALE,
    },
    {
      0: { title: 'Valentine\'s weekend', message: 'It is officially Valentine\'s weekend, and I wanted it to start with you reading this: you make ordinary days feel like something worth remembering.' },
      2: SWEET_FINALE,
    },
  ),
  funny: shortSets(
    'funny',
    { 0: { title: 'Warning', message: 'Warning: for the next seven days you will receive mandatory compliments. Resistance is futile. Please hydrate.' } },
    { 0: { title: 'Weekend warning', message: 'Warning: this Valentine\'s weekend comes with three days of mandatory compliments. Resistance is futile. Please hydrate.' } },
  ),
  'long-distance': shortSets(
    'long-distance',
    { 0: { title: 'One week to go', message: 'One week until Valentine\'s Day, and one week closer to the next hug. I am counting both.' } },
    { 0: { title: 'Valentine\'s weekend', message: 'It is Valentine\'s weekend and we are miles apart, but this envelope is proof that I am right there with you, counting down to Sunday.' } },
  ),
  coupons: shortSets(
    'coupons',
    {},
    { 0: { title: 'Weekend kickoff', message: 'Good for one Friday-night takeout dinner of your choice to kick off Valentine\'s weekend. I order, I pick it up, you relax.' } },
  ),
};

/** Wording that only fits the 14-day countdown; never allowed in a 3- or 7-day preset. */
export const FOURTEEN_DAY_WORDING = /fourteen|14 (?:days|notes)|two weeks|halfway|seven more/i;

/** The same guard per locale (FR / ES sets are written natively, so their 14-day wording differs). */
export const FOURTEEN_DAY_WORDING_BY_LOCALE: Record<CapsuleLocale, RegExp> = {
  en: FOURTEEN_DAY_WORDING,
  fr: /quatorze|14 (?:jours|mots|notes)|deux semaines|mi-parcours|mi-chemin|à moitié|sept autres/i,
  es: /catorce|14 (?:días|mensajes|notas)|dos semanas|a mitad|mitad del camino|siete más/i,
};

function localizedShortSets(c: LocalizedCategory): ShortSets {
  const pick = (count: number, overrides: Record<number, PresetNote>) =>
    c.notes.slice(c.notes.length - count).map((n, i) => overrides[i] ?? n);
  return { 3: pick(3, c.weekend), 7: pick(7, c.week) };
}
const strip = ({ key, label, blurb, notes }: LocalizedCategory): PresetCategory => ({ key, label, blurb, notes });

/** All three libraries, same keys and order: 4 categories × 14 notes. */
export const CAPSULE_PRESETS: Record<CapsuleLocale, PresetCategory[]> = {
  en: PRESET_CATEGORIES,
  fr: FR_CATEGORIES.map(strip),
  es: ES_CATEGORIES.map(strip),
};

const LOCALIZED_SHORT_SETS: Record<CapsuleLocale, Record<PresetKey, ShortSets>> = {
  en: SHORT_SETS,
  fr: Object.fromEntries(FR_CATEGORIES.map((c) => [c.key, localizedShortSets(c)])) as Record<PresetKey, ShortSets>,
  es: Object.fromEntries(ES_CATEGORIES.map((c) => [c.key, localizedShortSets(c)])) as Record<PresetKey, ShortSets>,
};

export function getPresetCategory(key: string | null | undefined, locale: CapsuleLocale = 'en'): PresetCategory | undefined {
  return (CAPSULE_PRESETS[locale] ?? PRESET_CATEGORIES).find((c) => c.key === key);
}

/** Notes for a capsule length: all 14 for 14 days, otherwise the dedicated 7-day or 3-day (Valentine's weekend) set. */
export function presetNotesForDuration(key: PresetKey, duration: CapsuleDuration, locale: CapsuleLocale = 'en'): PresetNote[] {
  const category = getPresetCategory(key, locale);
  if (!category) return [];
  if (duration === 14) return category.notes;
  return LOCALIZED_SHORT_SETS[locale][category.key][duration];
}

/** Hash for a "load this preset into the generator" link (always all 14 notes), e.g. `#preset=sweet&days=14`. */
export function presetLinkHash(key: PresetKey): string {
  return `#preset=${key}&days=14`;
}

function readPresetParams(raw: string): { key: PresetKey; duration: CapsuleDuration } | null {
  const params = new URLSearchParams(raw.replace(/^[#?]/, ''));
  const category = getPresetCategory(params.get('preset'));
  if (!category) return null;
  const days = Number(params.get('days'));
  const duration: CapsuleDuration = days === 3 || days === 7 || days === 14 ? days : 14;
  return { key: category.key, duration };
}

/**
 * Reads `#preset=<key>[&days=3|7|14]` (preferred) or the older `?preset=…&days=…` query for
 * /valentine-love-notes/. A valid preset without a valid `days` defaults to 14 so every note in the
 * library (Feb 1–14) is loaded. The hash wins when both are present. Returns null otherwise.
 */
export function resolvePresetLink(hash: string, search = ''): { key: PresetKey; duration: CapsuleDuration } | null {
  return readPresetParams(hash) ?? readPresetParams(search);
}
