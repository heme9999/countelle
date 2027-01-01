import routesConfig from '../data/routes.json';

export type Locale = 'en' | 'fr' | 'es';
export type EnOnlyRouteKey = keyof typeof routesConfig.enOnlyRoutes;
export type TrilingualRouteKey = keyof typeof routesConfig.trilingualRoutes;
export type SingleLocaleRouteKey = keyof typeof routesConfig.singleLocaleRoutes;
export type RouteGroup = TrilingualRouteKey | EnOnlyRouteKey | SingleLocaleRouteKey | 'none';

export const SITE_ORIGIN = routesConfig.siteOrigin;
export const EN_ONLY_ROUTES = routesConfig.enOnlyRoutes;
export const HOLIDAYS_2027_ROUTE = routesConfig.enOnlyRoutes.holidays2027;
export const FEDERAL_HOLIDAYS_2027_ROUTE = routesConfig.enOnlyRoutes.federalHolidays2027;
export const US_LONG_WEEKENDS_2027_ROUTE = routesConfig.enOnlyRoutes.usLongWeekends2027;
export const ABOUT_ROUTE = routesConfig.enOnlyRoutes.about;
export const CONTACT_ROUTE = routesConfig.enOnlyRoutes.contact;
export const PRIVACY_ROUTE = routesConfig.enOnlyRoutes.privacy;
export const TERMS_ROUTE = routesConfig.enOnlyRoutes.terms;
export const DISCLAIMER_ROUTE = routesConfig.enOnlyRoutes.disclaimer;
export const EASTER_ROUTE = routesConfig.enOnlyRoutes.easter;
export const MOTHERS_DAY_ROUTE = routesConfig.enOnlyRoutes.mothersDay;
export const THANKSGIVING_ROUTE = routesConfig.enOnlyRoutes.thanksgiving;
export const FEDERAL_OBSERVED_ROUTE = routesConfig.enOnlyRoutes.federalObserved;
export const HOW_COUNTDOWNS_WORK_ROUTE = routesConfig.enOnlyRoutes.howCountdownsWork;
export const MLK_DAY_ROUTE = routesConfig.enOnlyRoutes.mlkDay;
export const PRESIDENTS_DAY_ROUTE = routesConfig.enOnlyRoutes.presidentsDay;
export const ST_PATRICKS_DAY_ROUTE = routesConfig.enOnlyRoutes.stPatricksDay;
export const MEMORIAL_DAY_ROUTE = routesConfig.enOnlyRoutes.memorialDay;
export const JUNETEENTH_ROUTE = routesConfig.enOnlyRoutes.juneteenth;
export const INDEPENDENCE_DAY_ROUTE = routesConfig.enOnlyRoutes.independenceDay;
export const LABOR_DAY_ROUTE = routesConfig.enOnlyRoutes.laborDay;
export const HALLOWEEN_ROUTE = routesConfig.enOnlyRoutes.halloween;
export const FATHERS_DAY_ROUTE = routesConfig.enOnlyRoutes.fathersDay;
export const COLUMBUS_DAY_ROUTE = routesConfig.enOnlyRoutes.columbusDay;
export const VETERANS_DAY_ROUTE = routesConfig.enOnlyRoutes.veteransDay;
export const NEW_YEARS_EVE_ROUTE = routesConfig.enOnlyRoutes.newYearsEve;
export const HOLIDAYS_2028_ROUTE = routesConfig.enOnlyRoutes.holidays2028;
export const BANKS_OPEN_ROUTE = routesConfig.enOnlyRoutes.banksOpen;
export const MAIL_DELIVERY_ROUTE = routesConfig.enOnlyRoutes.mailDelivery;
export const AUTHORS_ROUTE = routesConfig.enOnlyRoutes.authors;
export const METHODOLOGY_ROUTE = routesConfig.enOnlyRoutes.methodology;
export const FAQ_ROUTE = routesConfig.enOnlyRoutes.faq;
export const VALENTINE_LOVE_NOTES_ROUTE = routesConfig.trilingualRoutes.valentineLoveNotes.en;
export const LOVE_NOTES_LIBRARY_ROUTE = routesConfig.trilingualRoutes.loveNotesLibrary.en;
export const CHRISTMAS_TREE_ROUTE = routesConfig.trilingualRoutes.christmasTree.en;
export const NEW_YEAR_CARD_ROUTE = routesConfig.trilingualRoutes.newYearCard.en;
export const COUPLES_QUIZ_ROUTE = routesConfig.trilingualRoutes.couplesQuiz.en;
export const SINGLE_LOCALE_ROUTES: Record<SingleLocaleRouteKey, { locale: Locale; path: string }> =
  routesConfig.singleLocaleRoutes as Record<SingleLocaleRouteKey, { locale: Locale; path: string }>;
export const FR_HOLIDAYS_2027_ROUTE = routesConfig.singleLocaleRoutes.frHolidays2027.path;
export const FR_PONTS_2027_ROUTE = routesConfig.singleLocaleRoutes.frPonts2027.path;
export const FR_PRIVACY_ROUTE = routesConfig.singleLocaleRoutes.frPrivacy.path;
export const ES_PRIVACY_ROUTE = routesConfig.singleLocaleRoutes.esPrivacy.path;
export const GUIDES_ROUTE = routesConfig.enOnlyRoutes.guides;
export const CLOSURES_2027_ROUTE = routesConfig.enOnlyRoutes.closures2027;
export const FIXED_VS_FLOATING_ROUTE = routesConfig.enOnlyRoutes.fixedVsFloating;
export const FEDERAL_VS_STATE_ROUTE = routesConfig.enOnlyRoutes.federalVsState;
export const ES_HOLIDAYS_2027_ROUTE = routesConfig.singleLocaleRoutes.esHolidays2027.path;
export const ES_PUENTES_2027_ROUTE = routesConfig.singleLocaleRoutes.esPuentes2027.path;

export const TRILINGUAL_ROUTES: Record<TrilingualRouteKey, Record<Locale, string>> =
  routesConfig.trilingualRoutes;

export const SITEMAP_PATHS: readonly string[] = routesConfig.sitemapPaths;

export interface HreflangLink {
  hreflang: Locale | 'x-default';
  href: string;
}

export function isTrilingualRouteKey(group: RouteGroup): group is TrilingualRouteKey {
  return group in TRILINGUAL_ROUTES;
}

function isEnOnlyRouteKey(group: RouteGroup): group is EnOnlyRouteKey {
  return group in EN_ONLY_ROUTES;
}

function isSingleLocaleRouteKey(group: RouteGroup): group is SingleLocaleRouteKey {
  return group in routesConfig.singleLocaleRoutes;
}

export function getHreflangLinks(group: RouteGroup): HreflangLink[] {
  if (group === 'none') {
    return [];
  }
  if (isSingleLocaleRouteKey(group)) {
    const { locale, path } = SINGLE_LOCALE_ROUTES[group];
    return [{ hreflang: locale, href: `${SITE_ORIGIN}${path}` }];
  }
  if (isEnOnlyRouteKey(group)) {
    const path = EN_ONLY_ROUTES[group];
    return [
      { hreflang: 'en', href: `${SITE_ORIGIN}${path}` },
      { hreflang: 'x-default', href: `${SITE_ORIGIN}${path}` },
    ];
  }
  const map = TRILINGUAL_ROUTES[group];
  return [
    { hreflang: 'en', href: `${SITE_ORIGIN}${map.en}` },
    { hreflang: 'fr', href: `${SITE_ORIGIN}${map.fr}` },
    { hreflang: 'es', href: `${SITE_ORIGIN}${map.es}` },
    { hreflang: 'x-default', href: `${SITE_ORIGIN}${map.en}` },
  ];
}

export interface LocaleCopy {
  langAttr: string;
  intlLocale: string;
  skipToContent: string;
  homeLabel: string;
  valentinesLabel: string;
  christmasLabel: string;
  newYearLabel: string;
  holidays2027Label: string;
  aboutLabel: string;
  contactLabel: string;
  privacyLabel: string;
  termsLabel: string;
  disclaimerLabel: string;
  authorsLabel: string;
  methodologyLabel: string;
  faqLabel: string;
  navAriaLabel: string;
  langSwitcherLabel: string;
  units: {
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
  };
  privacyNote: string;
  copyright: string;
  ogImageAlt: string;
  todayLine: (formattedDate: string) => string;
  daysAwayLabel: (calendarDays: number) => string;
  daysRemainingLabel: (calendarDays: number) => string;
  /** Countdown summary under the tiles, stated in calendar days so it never reads as contradicting the tiles. */
  summaryLine: (calendarDays: number, formattedDate: string) => string;
  /** Labels for the home-page countdown, which features whichever of Christmas / Valentine's Day comes first. */
  featured: {
    badgePrefix: string;
    christmas: { inline: string; badge: string };
    newYear: { inline: string; badge: string };
    valentines: { inline: string; badge: string };
    /** Sentence under the home countdown naming the currently featured holiday; recomputed live. */
    note: (inlineName: string, formattedDate: string) => string;
  };
  weeksLabel: (wholeWeeks: number, remDays: number, decimalWeeks: string) => string;
}

export const LOCALE_COPY: Record<Locale, LocaleCopy> = {
  en: {
    langAttr: 'en',
    intlLocale: 'en-US',
    skipToContent: 'Skip to content',
    homeLabel: 'Home',
    valentinesLabel: "Valentine's Day",
    christmasLabel: 'Christmas',
    newYearLabel: "New Year's Day",
    holidays2027Label: '2027 Holidays',
    aboutLabel: 'About',
    contactLabel: 'Contact',
    privacyLabel: 'Privacy Policy',
    termsLabel: 'Terms',
    disclaimerLabel: 'Disclaimer',
    authorsLabel: 'Who Runs Countelle',
    methodologyLabel: 'Methodology',
    faqLabel: 'FAQ',
    navAriaLabel: 'Primary navigation',
    langSwitcherLabel: 'Language selector',
    units: {
      days: 'Days',
      hours: 'Hours',
      minutes: 'Minutes',
      seconds: 'Seconds',
    },
    privacyNote:
      'Countelle is an independent calendar and holiday reference website and is not affiliated with any government agency. We measure aggregate traffic with Cloudflare Web Analytics. We may display third-party advertisements (such as Google AdSense), which may use cookies to serve relevant ads. See our Privacy Policy for details and opt-out options.',
    copyright: 'Countelle. All rights reserved',
    ogImageAlt: 'Countelle holiday countdown',
    todayLine: (date) => `Today is ${date}!`,
    daysAwayLabel: (n) => (n === 0 ? 'today' : n === 1 ? '1 day away' : `${n} days away`),
    daysRemainingLabel: (n) =>
      n === 0 ? 'today is the day' : n === 1 ? 'there is 1 day remaining' : `there are ${n} days remaining`,
    summaryLine: (n, date) =>
      `${n} calendar ${n === 1 ? 'day' : 'days'} until ${date} · ends at midnight, your local time`,
    featured: {
      badgePrefix: 'Next holiday',
      christmas: { inline: 'Christmas Day', badge: 'Christmas' },
      newYear: { inline: "New Year's Day", badge: "New Year's Day" },
      valentines: { inline: "Valentine's Day", badge: "Valentine's Day" },
      note: (name, date) => `Right now that holiday is ${name}, ${date}.`,
    },
    weeksLabel: (wholeWeeks, remDays, decimalWeeks) => {
      const wWord = wholeWeeks === 1 ? 'week' : 'weeks';
      const dWord = remDays === 1 ? 'day' : 'days';
      if (remDays === 0) return `${wholeWeeks} ${wWord}`;
      if (wholeWeeks === 0) return `${remDays} ${dWord} (${decimalWeeks} weeks)`;
      return `${wholeWeeks} ${wWord} and ${remDays} ${dWord} (${decimalWeeks} weeks)`;
    },
  },
  fr: {
    langAttr: 'fr',
    intlLocale: 'fr-FR',
    skipToContent: 'Aller au contenu',
    homeLabel: 'Accueil',
    valentinesLabel: 'Saint-Valentin',
    christmasLabel: 'Noël',
    newYearLabel: "Jour de l'An",
    holidays2027Label: 'Jours fériés US 2027 (EN)',
    aboutLabel: 'À propos (EN)',
    contactLabel: 'Contact (EN)',
    privacyLabel: 'Confidentialité (EN)',
    termsLabel: 'Conditions (EN)',
    disclaimerLabel: 'Mentions (EN)',
    authorsLabel: 'Auteur (EN)',
    methodologyLabel: 'Méthodologie (EN)',
    faqLabel: 'FAQ (EN)',
    navAriaLabel: 'Navigation principale',
    langSwitcherLabel: 'Sélecteur de langue',
    units: {
      days: 'Jours',
      hours: 'Heures',
      minutes: 'Minutes',
      seconds: 'Secondes',
    },
    privacyNote:
      'Countelle est un site indépendant de référence sur les calendriers et les fêtes, sans lien avec aucune administration. Nous mesurons le trafic global avec Cloudflare Web Analytics. Nous pouvons afficher des publicités tierces (comme Google AdSense), susceptibles d’utiliser des cookies. Consultez notre politique de confidentialité pour les détails et les options de refus.',
    copyright: 'Countelle. Tous droits réservés',
    ogImageAlt: 'Countelle — compte à rebours des fêtes',
    todayLine: (date) => `Aujourd'hui, c'est le ${date}\u00A0!`,
    daysAwayLabel: (n) => (n === 0 ? "aujourd'hui" : n === 1 ? 'dans 1 jour' : `dans ${n} jours`),
    daysRemainingLabel: (n) =>
      n === 0 ? "c'est aujourd'hui" : n === 1 ? 'il reste 1 jour' : `il reste ${n} jours`,
    summaryLine: (n, date) =>
      `${n} ${n === 1 ? 'jour calendaire' : 'jours calendaires'} avant le ${date} · fin à minuit, heure locale`,
    featured: {
      badgePrefix: 'Prochaine fête',
      christmas: { inline: 'Noël', badge: 'Noël' },
      newYear: { inline: 'le Jour de l’An', badge: 'Jour de l’An' },
      valentines: { inline: 'la Saint-Valentin', badge: 'Saint-Valentin' },
      note: (name, date) => `Pour l’instant, cette fête est ${name}, le ${date}.`,
    },
    weeksLabel: (wholeWeeks, remDays, decimalWeeks) => {
      const wWord = wholeWeeks < 2 ? 'semaine' : 'semaines';
      const dWord = remDays < 2 ? 'jour' : 'jours';
      const decFr = decimalWeeks.replace('.', ',');
      const decWord = Number(decimalWeeks) < 2 ? 'semaine' : 'semaines';
      if (remDays === 0) return `${wholeWeeks} ${wWord}`;
      if (wholeWeeks === 0) return `${remDays} ${dWord} (${decFr} ${decWord})`;
      return `${wholeWeeks} ${wWord} et ${remDays} ${dWord} (${decFr} ${decWord})`;
    },
  },
  es: {
    langAttr: 'es',
    intlLocale: 'es-ES',
    skipToContent: 'Ir al contenido',
    homeLabel: 'Inicio',
    valentinesLabel: 'San Valentín',
    christmasLabel: 'Navidad',
    newYearLabel: 'Año Nuevo',
    holidays2027Label: 'Festivos de EE. UU. 2027 (EN)',
    aboutLabel: 'Acerca de (EN)',
    contactLabel: 'Contacto (EN)',
    privacyLabel: 'Privacidad (EN)',
    termsLabel: 'Términos (EN)',
    disclaimerLabel: 'Aviso legal (EN)',
    authorsLabel: 'Autor (EN)',
    methodologyLabel: 'Metodología (EN)',
    faqLabel: 'Preguntas frecuentes (EN)',
    navAriaLabel: 'Navegación principal',
    langSwitcherLabel: 'Selector de idioma',
    units: {
      days: 'Días',
      hours: 'Horas',
      minutes: 'Minutos',
      seconds: 'Segundos',
    },
    privacyNote:
      'Countelle es un sitio independiente de referencia sobre calendarios y días festivos, sin vínculo con ningún organismo público. Medimos el tráfico agregado con Cloudflare Web Analytics. Podemos mostrar anuncios de terceros (como Google AdSense), que pueden usar cookies. Consulta nuestra política de privacidad para más detalles y opciones de exclusión.',
    copyright: 'Countelle. Todos los derechos reservados',
    ogImageAlt: 'Countelle — cuenta regresiva de fiestas',
    todayLine: (date) => `¡Hoy es ${date}!`,
    daysAwayLabel: (n) => (n === 0 ? 'hoy' : n === 1 ? 'falta 1 día' : `faltan ${n} días`),
    daysRemainingLabel: (n) =>
      n === 0 ? 'hoy es el día' : n === 1 ? 'falta 1 día' : `faltan ${n} días`,
    summaryLine: (n, date) =>
      `${n} ${n === 1 ? 'día natural' : 'días naturales'} hasta el ${date} · termina a medianoche, hora local`,
    featured: {
      badgePrefix: 'Próxima fecha',
      christmas: { inline: 'Navidad', badge: 'Navidad' },
      newYear: { inline: 'Año Nuevo', badge: 'Año Nuevo' },
      valentines: { inline: 'el Día de San Valentín', badge: 'San Valentín' },
      note: (name, date) => `Por ahora, esa fecha destacada es ${name}, el ${date}.`,
    },
    weeksLabel: (wholeWeeks, remDays, decimalWeeks) => {
      const wWord = wholeWeeks === 1 ? 'semana' : 'semanas';
      const dWord = remDays === 1 ? 'día' : 'días';
      if (remDays === 0) return `${wholeWeeks} ${wWord}`;
      if (wholeWeeks === 0) return `${remDays} ${dWord} (${decimalWeeks} semanas)`;
      return `${wholeWeeks} ${wWord} y ${remDays} ${dWord} (${decimalWeeks} semanas)`;
    },
  },
};
