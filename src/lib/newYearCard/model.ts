/**
 * 2027 New Year Wish Card Maker (/new-year-card/, /fr/carte-de-voeux-2027/, /es/tarjeta-ano-nuevo-2027/) —
 * data model, localized presets, To/From formatting and text normalization.
 * Pure: runs in Astro (build), the browser, Pages Functions and vitest. Nothing is ever stored on a server:
 * the whole card lives in the `?card=` share link (see codec.ts).
 */
import { cleanRecipient, cleanSender, cleanText, shouldElideFrenchDe } from '../christmasTree/model';

export { cleanText, graphemes } from '../christmasTree/model';

export type CardLang = 'en' | 'fr' | 'es';
export const CARD_LANGS: readonly CardLang[] = ['en', 'fr', 'es'];
export function normalizeCardLang(v: unknown): CardLang {
  return v === 'fr' || v === 'es' ? v : 'en';
}

export const CARD_SCHEMA_VERSION = 1 as const;
export const WISH_COUNT = 7;
export const BADGE_COUNT = 3;
export const CARD_YEAR = 2027;

/** Per-field caps, in user-perceived characters (grapheme clusters). */
export const CARD_LIMITS = {
  title: 40,
  subtitle: 48,
  wish: 48,
  badge: 16,
  to: 24,
  from: 24,
} as const;

export type CardPresetKey = 'fresh' | 'partner' | 'family' | 'goals' | 'humor';
export const CARD_PRESET_KEYS: readonly CardPresetKey[] = ['fresh', 'partner', 'family', 'goals', 'humor'];
export const DEFAULT_CARD_PRESET: CardPresetKey = 'fresh';

export interface CardState {
  preset: CardPresetKey;
  lang: CardLang;
  /** Optional recipient, shown as `For {to} · {subtitle}`. */
  to: string;
  /** Optional sender, shown as the gold signature `— From {from} —`. */
  from: string;
  title: string;
  subtitle: string;
  /** Exactly WISH_COUNT entries (may be empty strings). */
  wishes: string[];
  /** Exactly BADGE_COUNT entries (may be empty strings). */
  badges: string[];
}

export interface CardPreset {
  key: CardPresetKey;
  label: string;
  /** One sentence for the static explainer section. */
  description: string;
  wishes: readonly string[];
  badges: readonly string[];
}

/** Default title / subtitle per language (the same for every preset; both editable). */
export const CARD_DEFAULT_TEXT: Record<CardLang, { title: string; subtitle: string }> = {
  en: { title: 'Happy New Year 2027', subtitle: "Everything I'm wishing for you" },
  fr: { title: 'Bonne Année 2027', subtitle: 'Tout ce que je te souhaite' },
  es: { title: 'Feliz Año Nuevo 2027', subtitle: 'Todo lo que te deseo' },
};

export const CARD_PRESETS: Readonly<Record<CardLang, readonly CardPreset[]>> = {
  en: [
    {
      key: 'fresh',
      label: 'Fresh Start',
      description: 'Light, hopeful wishes for anyone: health, calm mornings, courage and a happy new chapter.',
      wishes: [
        'A fresh start that feels light',
        'Good health, all year long',
        'Calm mornings and easy days',
        'Courage for the big decisions',
        'People who make you laugh',
        'New places worth exploring',
        'Your happiest chapter yet',
      ],
      badges: ['Good Luck', 'Peace of Mind', 'Big Wins'],
    },
    {
      key: 'partner',
      label: 'For My Partner',
      description: 'A love note for your other half, from slow Sunday mornings to dancing in the kitchen again.',
      wishes: [
        'More slow Sunday mornings together',
        'A trip just for the two of us',
        'Laughing until we can’t breathe',
        'Dancing in the kitchen again',
        'Growing, side by side',
        'Every ordinary day, with you',
        'Another year of us',
      ],
      badges: ['Us', 'Adventure', 'Forever'],
    },
    {
      key: 'family',
      label: 'Family & Friends',
      description: 'Warm wishes for the people around your table: long dinners, more visits and inside jokes.',
      wishes: [
        'Long dinners that run late',
        'Health for everyone we love',
        'More visits, fewer excuses',
        'Inside jokes that never get old',
        'Help whenever it is needed',
        'A full table at every celebration',
        'Making memories together',
      ],
      badges: ['Health', 'Togetherness', 'Joy'],
    },
    {
      key: 'goals',
      label: 'Big Goals & Career',
      description: 'Encouragement for a colleague or friend with plans: brave ideas, real focus and rest without guilt.',
      wishes: [
        'The promotion you have earned',
        'Brave ideas, boldly launched',
        'Focus that actually lasts',
        'A mentor who believes in you',
        'Projects you are proud of',
        'Rest without the guilt',
        'Your biggest win so far',
      ],
      badges: ['Success', 'Growth', 'Balance'],
    },
    {
      key: 'humor',
      label: '2027 Humor',
      description: 'Resolutions everyone recognizes, from finally using the gym membership to eight hours of sleep.',
      wishes: [
        'Actually use my gym membership',
        '8 hours of sleep',
        'Reply to emails before Friday',
        'Find matching socks first try',
        'Drink water, not just coffee',
        'Keep one houseplant alive',
        'Write 2027, not 2026',
      ],
      badges: ['Naps', 'Snacks', 'Zero Drama'],
    },
  ],
  fr: [
    {
      key: 'fresh',
      label: 'Nouveau départ',
      description: 'Des vœux simples et lumineux pour tout le monde : la santé, des matins calmes, du courage et un beau chapitre.',
      wishes: [
        'Un nouveau départ tout en légèreté',
        'La santé, toute l’année',
        'Des matins calmes et des jours doux',
        'Du courage pour les grands choix',
        'Des gens qui te font rire',
        'De nouveaux horizons à explorer',
        'Ton plus beau chapitre',
      ],
      badges: ['Bonne chance', 'Sérénité', 'Belles victoires'],
    },
    {
      key: 'partner',
      label: 'Pour mon amour',
      description: 'Un mot doux pour votre moitié, des dimanches à traîner ensemble aux danses improvisées dans la cuisine.',
      wishes: [
        'Plus de dimanches à traîner ensemble',
        'Un voyage rien que pour nous deux',
        'Rire à en avoir mal au ventre',
        'Danser encore dans la cuisine',
        'Grandir côte à côte',
        'Chaque jour ordinaire, avec toi',
        'Encore une année à nous',
      ],
      badges: ['Nous', 'Aventure', 'Toujours'],
    },
    {
      key: 'family',
      label: 'Famille et amis',
      description: 'Des vœux chaleureux pour ceux qui partagent votre table : longs dîners, visites et fous rires.',
      wishes: [
        'De longs dîners qui finissent tard',
        'La santé pour tous ceux qu’on aime',
        'Plus de visites, moins d’excuses',
        'Des fous rires qui ne vieillissent pas',
        'Un coup de main quand il le faut',
        'Une grande tablée à chaque fête',
        'De beaux souvenirs ensemble',
      ],
      badges: ['Santé', 'Partage', 'Joie'],
    },
    {
      key: 'goals',
      label: 'Objectifs et carrière',
      description: 'Des encouragements pour un collègue ou un ami plein de projets : idées audacieuses, concentration et repos.',
      wishes: [
        'La promotion que tu mérites',
        'Des idées audacieuses, enfin lancées',
        'Une concentration qui dure',
        'Un mentor qui croit en toi',
        'Des projets qui te ressemblent',
        'Du repos sans culpabilité',
        'Ta plus belle réussite',
      ],
      badges: ['Réussite', 'Évolution', 'Équilibre'],
    },
    {
      key: 'humor',
      label: 'Humour 2027',
      description: 'Les bonnes résolutions que tout le monde connaît, d’aller enfin à la salle de sport à dormir huit heures.',
      wishes: [
        'Aller enfin à la salle de sport',
        'Dormir 8 heures',
        'Répondre aux mails avant vendredi',
        'Trouver deux chaussettes assorties',
        'Boire de l’eau, pas que du café',
        'Garder une plante en vie',
        'Écrire 2027 et non 2026',
      ],
      badges: ['Siestes', 'Apéros', 'Zéro drame'],
    },
  ],
  es: [
    {
      key: 'fresh',
      label: 'Nuevo comienzo',
      description: 'Deseos sencillos y luminosos para cualquiera: salud, mañanas tranquilas, valor y un capítulo feliz.',
      wishes: [
        'Un nuevo comienzo ligero',
        'Salud durante todo el año',
        'Mañanas tranquilas y días fáciles',
        'Valor para las grandes decisiones',
        'Gente que te haga reír',
        'Nuevos lugares por descubrir',
        'Tu mejor capítulo hasta ahora',
      ],
      badges: ['Buena suerte', 'Paz mental', 'Grandes logros'],
    },
    {
      key: 'partner',
      label: 'Para mi pareja',
      description: 'Una nota de amor para tu media naranja, de los domingos lentos a volver a bailar en la cocina.',
      wishes: [
        'Más domingos lentos juntos',
        'Un viaje solo para los dos',
        'Reír hasta que duela la barriga',
        'Volver a bailar en la cocina',
        'Crecer el uno junto al otro',
        'Cada día normal, contigo',
        'Otro año de nosotros',
      ],
      badges: ['Nosotros', 'Aventura', 'Siempre'],
    },
    {
      key: 'family',
      label: 'Familia y amigos',
      description: 'Deseos cálidos para quienes comparten tu mesa: sobremesas largas, más visitas y bromas de siempre.',
      wishes: [
        'Sobremesas largas que acaban tarde',
        'Salud para todos los que queremos',
        'Más visitas, menos excusas',
        'Bromas que nunca pasan de moda',
        'Ayuda siempre que haga falta',
        'Una mesa llena en cada fiesta',
        'Recuerdos bonitos juntos',
      ],
      badges: ['Salud', 'Unión', 'Alegría'],
    },
    {
      key: 'goals',
      label: 'Metas y carrera',
      description: 'Ánimo para un compañero o amigo con planes: ideas valientes, concentración y descanso sin culpa.',
      wishes: [
        'El ascenso que te mereces',
        'Ideas valientes hechas realidad',
        'Una concentración que dure',
        'Un mentor que crea en ti',
        'Proyectos que te enorgullezcan',
        'Descansar sin culpa',
        'Tu mayor logro hasta ahora',
      ],
      badges: ['Éxito', 'Crecimiento', 'Equilibrio'],
    },
    {
      key: 'humor',
      label: 'Humor 2027',
      description: 'Los propósitos que todos conocemos, de usar por fin el gimnasio a dormir ocho horas seguidas.',
      wishes: [
        'Usar por fin el gimnasio',
        'Dormir 8 horas',
        'Contestar correos antes del viernes',
        'Encontrar calcetines a la primera',
        'Beber agua, no solo café',
        'Mantener viva una planta',
        'Escribir 2027 y no 2026',
      ],
      badges: ['Siestas', 'Picoteo', 'Cero dramas'],
    },
  ],
};

export function isCardPresetKey(v: unknown): v is CardPresetKey {
  return typeof v === 'string' && (CARD_PRESET_KEYS as readonly string[]).includes(v);
}

export function getCardPreset(key: CardPresetKey, lang: CardLang = 'en'): CardPreset {
  const list = CARD_PRESETS[normalizeCardLang(lang)];
  return list.find((p) => p.key === key) ?? list[0]!;
}

/** A fresh card for a preset (To / From empty). */
export function buildCardPreset(key: CardPresetKey = DEFAULT_CARD_PRESET, lang: CardLang = 'en'): CardState {
  const l = normalizeCardLang(lang);
  const p = getCardPreset(key, l);
  return {
    preset: p.key,
    lang: l,
    to: '',
    from: '',
    title: CARD_DEFAULT_TEXT[l].title,
    subtitle: CARD_DEFAULT_TEXT[l].subtitle,
    wishes: [...p.wishes],
    badges: [...p.badges],
  };
}

function fixedLength(values: unknown, count: number, max: number): string[] {
  const arr = Array.isArray(values) ? values : [];
  return Array.from({ length: count }, (_, i) => cleanText(arr[i], max));
}

/** Coerce anything (form values, decoded JSON) into a safe, fully populated CardState. */
export function normalizeCard(input: Partial<CardState> | null | undefined): CardState {
  const src = input ?? {};
  return {
    preset: isCardPresetKey(src.preset) ? src.preset : DEFAULT_CARD_PRESET,
    lang: normalizeCardLang(src.lang),
    to: cleanText(cleanRecipient(src.to), CARD_LIMITS.to),
    from: cleanText(cleanSender(src.from), CARD_LIMITS.from),
    title: cleanText(src.title, CARD_LIMITS.title),
    subtitle: cleanText(src.subtitle, CARD_LIMITS.subtitle),
    wishes: fixedLength(src.wishes, WISH_COUNT, CARD_LIMITS.wish),
    badges: fixedLength(src.badges, BADGE_COUNT, CARD_LIMITS.badge),
  };
}

const TO_PREFIX: Record<CardLang, string> = { en: 'For', fr: 'Pour', es: 'Para' };

/** `For {to} · {subtitle}` (FR `Pour`, ES `Para`); just the subtitle without a recipient. */
export function formatCardSubtitle(to: string, subtitle: string, lang: CardLang): string {
  const name = cleanText(cleanRecipient(to), CARD_LIMITS.to);
  if (!name) return subtitle;
  const prefix = TO_PREFIX[normalizeCardLang(lang)];
  return subtitle ? `${prefix} ${name} · ${subtitle}` : `${prefix} ${name}`;
}

/** Footer line when there is no sender. */
export const CARD_DEFAULT_SIGNATURE: Record<CardLang, string> = {
  en: 'Wishing You a Bright 2027',
  fr: 'Une année 2027 lumineuse',
  es: 'Que tu 2027 brille',
};

/** `— From {from} —` / `— De la part de {from} —` (elided: `— De la part d'Alex —`) / `— De parte de {from} —`. */
export function formatCardSignature(from: string, lang: CardLang): string {
  const l = normalizeCardLang(lang);
  const name = cleanText(cleanSender(from), CARD_LIMITS.from);
  if (!name) return CARD_DEFAULT_SIGNATURE[l];
  if (l === 'fr') return shouldElideFrenchDe(name) ? `— De la part d'${name} —` : `— De la part de ${name} —`;
  if (l === 'es') return `— De parte de ${name} —`;
  return `— From ${name} —`;
}

/** Every preset wish in a language, de-duplicated: the pool behind ✨ Random inspiration. */
export function inspirationPool(lang: CardLang): string[] {
  return [...new Set(CARD_PRESETS[normalizeCardLang(lang)].flatMap((p) => p.wishes))];
}

/** Seven distinct wishes drawn from the pool (Fisher–Yates with an injectable random source). */
export function randomInspiration(lang: CardLang, rand: () => number = Math.random): string[] {
  const pool = inspirationPool(lang);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j]!, pool[i]!];
  }
  return pool.slice(0, WISH_COUNT);
}

/** True when the wishes differ from the preset they came from (typed by hand or an edited copy). */
export function wishesEdited(state: Pick<CardState, 'preset' | 'lang' | 'wishes'>): boolean {
  const base = getCardPreset(state.preset, state.lang).wishes;
  return state.wishes.some((w, i) => cleanText(w, CARD_LIMITS.wish) !== (base[i] ?? ''));
}

/** A card with no wish text at all cannot be shared or downloaded. */
export function isEmptyCard(state: Pick<CardState, 'wishes'>): boolean {
  return state.wishes.every((w) => !w.trim());
}
