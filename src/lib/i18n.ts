import routesConfig from '../data/routes.json';

export type Locale = 'en' | 'fr' | 'es';
export type RouteGroup = 'home' | 'valentines' | 'christmas' | 'holidays2027' | 'none';

export const SITE_ORIGIN = routesConfig.siteOrigin;
export const HOLIDAYS_2027_ROUTE = routesConfig.enOnlyRoutes.holidays2027;

export const TRILINGUAL_ROUTES: Record<'home' | 'valentines' | 'christmas', Record<Locale, string>> =
  routesConfig.trilingualRoutes;

export const SITEMAP_PATHS: readonly string[] = routesConfig.sitemapPaths;

export interface HreflangLink {
  hreflang: Locale | 'x-default';
  href: string;
}

export function getHreflangLinks(group: RouteGroup): HreflangLink[] {
  if (group === 'holidays2027' || group === 'none') {
    return [];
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
  holidays2027Label: string;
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
    valentines: { inline: string; badge: string };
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
    holidays2027Label: '2027 Holidays',
    navAriaLabel: 'Primary navigation',
    langSwitcherLabel: 'Language selector',
    units: {
      days: 'Days',
      hours: 'Hours',
      minutes: 'Minutes',
      seconds: 'Seconds',
    },
    privacyNote:
      'Privacy: Countelle collects no personal data, sets no cookies, and uses cookieless Cloudflare Web Analytics.',
    copyright: 'Countelle',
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
      valentines: { inline: "Valentine's Day", badge: "Valentine's Day" },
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
    holidays2027Label: 'Jours fériés US 2027 (EN)',
    navAriaLabel: 'Navigation principale',
    langSwitcherLabel: 'Sélecteur de langue',
    units: {
      days: 'Jours',
      hours: 'Heures',
      minutes: 'Minutes',
      seconds: 'Secondes',
    },
    privacyNote:
      'Confidentialité : Countelle ne collecte aucune donnée personnelle, n’utilise aucun cookie et mesure l’audience avec Cloudflare Web Analytics, sans cookie.',
    copyright: 'Countelle',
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
      valentines: { inline: 'la Saint-Valentin', badge: 'Saint-Valentin' },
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
    holidays2027Label: 'Festivos de EE. UU. 2027 (EN)',
    navAriaLabel: 'Navegación principal',
    langSwitcherLabel: 'Selector de idioma',
    units: {
      days: 'Días',
      hours: 'Horas',
      minutes: 'Minutos',
      seconds: 'Segundos',
    },
    privacyNote:
      'Privacidad: Countelle no recopila datos personales, no utiliza cookies y mide la audiencia con Cloudflare Web Analytics sin cookies.',
    copyright: 'Countelle',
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
      valentines: { inline: 'el Día de San Valentín', badge: 'San Valentín' },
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
