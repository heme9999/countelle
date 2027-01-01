/**
 * Footer directory copy for every page language (QA r1 BLOCKER 1: zero English UI on /fr/* and /es/*).
 *
 * The footer links every sitemap URL on every page (scripts/validate-site.mjs), so FR / ES pages still link the
 * English-only guides — but each label is written in the page's language. Where a FR / ES page exists, its own
 * name is used; English-only pages get a natural FR / ES name, and the column heading says the pages are in English.
 * `en` values are the original English labels and render byte-identically on English pages.
 */
import type { Locale } from './i18n';

type L10n = Record<Locale, string>;

export const FOOTER_HEADINGS: Record<
  Locale,
  { aria: string; countdowns: string; guides: string; languages: string; trust: string; fr: string; es: string }
> = {
  en: {
    aria: 'Site directory',
    countdowns: 'Holiday Countdowns',
    guides: 'Calendars & Guides',
    languages: 'Français & Español',
    trust: 'About & Policies',
    fr: 'Français',
    es: 'Español',
  },
  fr: {
    aria: 'Plan du site',
    countdowns: 'Comptes à rebours (en anglais)',
    guides: 'Calendriers et guides (en anglais)',
    languages: 'Pages en français et en espagnol',
    trust: 'À propos et mentions (en anglais)',
    fr: 'En français',
    es: 'En espagnol',
  },
  es: {
    aria: 'Directorio del sitio',
    countdowns: 'Cuentas regresivas (en inglés)',
    guides: 'Calendarios y guías (en inglés)',
    languages: 'Páginas en francés y español',
    trust: 'Acerca de y políticas (en inglés)',
    fr: 'En francés',
    es: 'En español',
  },
};

/** Column 1 — English countdown pages, in sitemap order. */
export const FOOTER_COUNTDOWN_LABELS: Record<string, L10n> = {
  christmas: { en: 'Christmas', fr: 'Noël', es: 'Navidad' },
  valentines: { en: "Valentine's Day", fr: 'Saint-Valentin', es: 'San Valentín' },
  newYear: { en: "New Year's Day", fr: 'Jour de l’An', es: 'Año Nuevo' },
  newYearsEve: { en: "New Year's Eve", fr: 'Saint-Sylvestre', es: 'Nochevieja' },
  mlk: { en: 'MLK Jr. Day', fr: 'Journée Martin Luther King', es: 'Día de Martin Luther King' },
  presidents: { en: "Presidents' Day", fr: 'Jour des présidents', es: 'Día de los Presidentes' },
  stPatricks: { en: "St. Patrick's Day", fr: 'Saint-Patrick', es: 'Día de San Patricio' },
  easter: { en: 'Easter', fr: 'Pâques', es: 'Pascua' },
  mothers: { en: "Mother's Day", fr: 'Fête des mères', es: 'Día de la Madre' },
  memorial: { en: 'Memorial Day', fr: 'Jour du Souvenir américain', es: 'Día de los Caídos' },
  fathers: { en: "Father's Day", fr: 'Fête des pères', es: 'Día del Padre' },
  juneteenth: { en: 'Juneteenth', fr: 'Juneteenth, fin de l’esclavage', es: 'Juneteenth, fin de la esclavitud' },
  independence: { en: 'Fourth of July', fr: 'Fête de l’Indépendance (4 juillet)', es: 'Día de la Independencia (4 de julio)' },
  labor: { en: 'Labor Day', fr: 'Fête du Travail américaine', es: 'Día del Trabajo en EE. UU.' },
  columbus: { en: 'Columbus Day', fr: 'Jour de Christophe Colomb', es: 'Día de la Hispanidad (Colón)' },
  halloween: { en: 'Halloween', fr: 'Halloween', es: 'Halloween' },
  veterans: { en: 'Veterans Day', fr: 'Jour des anciens combattants', es: 'Día de los Veteranos' },
  thanksgiving: { en: 'Thanksgiving', fr: 'Action de grâce', es: 'Día de Acción de Gracias' },
};

/** Column 2 — English calendars, guides and tools. */
export const FOOTER_GUIDE_LABELS: Record<string, L10n> = {
  holidays2027: { en: '2027 US Holidays', fr: 'Jours fériés américains 2027', es: 'Festivos de EE. UU. 2027' },
  federal2027: { en: 'Federal Holidays 2027', fr: 'Jours fériés fédéraux 2027', es: 'Festivos federales 2027' },
  longWeekends2027: { en: '2027 US Long Weekends', fr: 'Week-ends prolongés 2027 aux États-Unis', es: 'Fines de semana largos 2027 en EE. UU.' },
  holidays2028: { en: '2028 US Holidays', fr: 'Jours fériés américains 2028', es: 'Festivos de EE. UU. 2028' },
  observed: { en: 'Federal Observed Rules', fr: 'Report des jours fériés fédéraux', es: 'Reglas de traslado de festivos federales' },
  federalVsState: { en: 'Federal vs. State Holidays', fr: 'Jours fériés fédéraux ou d’État', es: 'Festivos federales o estatales' },
  fixedVsFloating: { en: 'Fixed vs. Floating Holidays', fr: 'Jours fériés fixes ou mobiles', es: 'Festivos fijos o móviles' },
  closures2027: { en: '2027 Holiday Closures', fr: 'Fermetures des jours fériés 2027', es: 'Cierres por festivos 2027' },
  banks: { en: 'Are Banks Open?', fr: 'Les banques sont-elles ouvertes ?', es: '¿Abren los bancos?' },
  mail: { en: 'Is Mail Delivered?', fr: 'Le courrier est-il distribué ?', es: '¿Se reparte el correo?' },
  howCountdowns: { en: 'How Countdowns Work', fr: 'Fonctionnement des comptes à rebours', es: 'Cómo funcionan las cuentas regresivas' },
  loveNotes: { en: 'Valentine Love Notes Capsule', fr: 'Capsule de mots doux', es: 'Cápsula de mensajes de amor' },
  loveNotesLibrary: { en: '14 Days of Love Notes', fr: '14 jours de mots doux', es: '14 días de mensajes de amor' },
  christmasTree: { en: 'Text Christmas Tree Generator', fr: 'Sapin de Noël texte', es: 'Árbol de Navidad de texto' },
  newYearCard: { en: '2027 New Year Wish Card Maker', fr: 'Créateur de carte de vœux 2027', es: 'Creador de tarjetas de Año Nuevo 2027' },
  couplesQuiz: { en: "Valentine's Couples Quiz", fr: 'Quiz de couple Saint-Valentin', es: 'Test de pareja de San Valentín' },
  allGuides: { en: 'All Guides', fr: 'Tous les guides', es: 'Todas las guías' },
};

/**
 * Column 3 — the FR and ES pages. `en` is the label English pages already show (unchanged); `fr` / `es` is the label
 * on a page in that language (native name for its own pages, a translated name for the other language's pages).
 */
export const FOOTER_FR_LABELS: Record<string, L10n> = {
  home: { en: 'Accueil (FR)', fr: 'Accueil', es: 'Inicio en francés' },
  christmas: { en: 'Noël', fr: 'Noël', es: 'Navidad' },
  valentines: { en: 'Saint-Valentin', fr: 'Saint-Valentin', es: 'San Valentín' },
  newYear: { en: 'Jour de l’An', fr: 'Jour de l’An', es: 'Año Nuevo' },
  holidays2027: { en: 'Jours fériés 2027 (FR)', fr: 'Jours fériés 2027 en France', es: 'Días festivos 2027 en Francia' },
  ponts2027: { en: 'Ponts 2027 (FR)', fr: 'Ponts 2027 en France', es: 'Puentes 2027 en Francia' },
  christmasTree: { en: 'Sapin de Noël texte', fr: 'Sapin de Noël texte', es: 'Árbol de Navidad de texto' },
  newYearCard: { en: 'Carte de vœux 2027', fr: 'Carte de vœux 2027', es: 'Tarjeta de felicitación 2027 en francés' },
  valentineLoveNotes: { en: 'Capsule de mots doux', fr: 'Capsule de mots doux', es: 'Cápsula de mensajes de amor' },
  loveNotesLibrary: { en: '14 jours de mots doux', fr: '14 jours de mots doux', es: '14 días de mensajes de amor' },
  couplesQuiz: { en: 'Quiz de couple Saint-Valentin', fr: 'Quiz de couple Saint-Valentin', es: 'Test de pareja en francés' },
  privacy: { en: 'Confidentialité (FR)', fr: 'Confidentialité', es: 'Privacidad en francés' },
};

export const FOOTER_ES_LABELS: Record<string, L10n> = {
  home: { en: 'Inicio (ES)', fr: 'Accueil en espagnol', es: 'Inicio' },
  christmas: { en: 'Navidad', fr: 'Noël', es: 'Navidad' },
  valentines: { en: 'San Valentín', fr: 'Saint-Valentin', es: 'San Valentín' },
  newYear: { en: 'Año Nuevo', fr: 'Jour de l’An', es: 'Año Nuevo' },
  holidays2027: { en: 'Días festivos 2027 (ES)', fr: 'Jours fériés 2027 en Espagne', es: 'Días festivos 2027 en España' },
  puentes2027: { en: 'Puentes 2027 (ES)', fr: 'Ponts 2027 en Espagne', es: 'Puentes 2027 en España' },
  christmasTree: { en: 'Árbol de Navidad de texto', fr: 'Sapin de Noël texte', es: 'Árbol de Navidad de texto' },
  newYearCard: { en: 'Tarjeta de Año Nuevo 2027', fr: 'Carte du Nouvel An 2027 en espagnol', es: 'Tarjeta de Año Nuevo 2027' },
  valentineLoveNotes: { en: 'Cápsula de mensajes de amor', fr: 'Capsule de mots doux', es: 'Cápsula de mensajes de amor' },
  loveNotesLibrary: { en: '14 días de mensajes de amor', fr: '14 jours de mots doux', es: '14 días de mensajes de amor' },
  couplesQuiz: { en: 'Test de pareja de San Valentín', fr: 'Quiz de couple en espagnol', es: 'Test de pareja de San Valentín' },
  privacy: { en: 'Privacidad (ES)', fr: 'Confidentialité en espagnol', es: 'Privacidad' },
};

/** Column 4 — English trust pages (labels on English pages come from LOCALE_COPY.en, unchanged). */
export const FOOTER_TRUST_LABELS: Record<string, Record<'fr' | 'es', string>> = {
  home: { fr: 'Accueil en anglais', es: 'Inicio en inglés' },
  about: { fr: 'À propos', es: 'Acerca de' },
  authors: { fr: 'Auteur', es: 'Autor' },
  methodology: { fr: 'Méthodologie', es: 'Metodología' },
  faq: { fr: 'Questions fréquentes', es: 'Preguntas frecuentes' },
  contact: { fr: 'Nous contacter', es: 'Contacto' },
  privacy: { fr: 'Politique de confidentialité', es: 'Política de privacidad' },
  terms: { fr: 'Conditions d’utilisation', es: 'Condiciones de uso' },
  disclaimer: { fr: 'Avertissement', es: 'Aviso legal' },
};
