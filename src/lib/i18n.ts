export type Locale = 'en' | 'fr' | 'es';
export type RouteGroup = 'home' | 'valentines' | 'christmas' | 'holidays2027' | 'none';

export const SITE_ORIGIN = 'https://countelle.com';

export const TRILINGUAL_ROUTES: Record<'home' | 'valentines' | 'christmas', Record<Locale, string>> = {
  home: {
    en: '/',
    fr: '/fr/',
    es: '/es/',
  },
  valentines: {
    en: '/valentines-day/',
    fr: '/fr/saint-valentin/',
    es: '/es/dia-de-san-valentin/',
  },
  christmas: {
    en: '/christmas/',
    fr: '/fr/noel/',
    es: '/es/navidad/',
  },
};

export const SITEMAP_PATHS: readonly string[] = [
  '/',
  '/holidays-2027/',
  '/valentines-day/',
  '/christmas/',
  '/fr/',
  '/fr/saint-valentin/',
  '/fr/noel/',
  '/es/',
  '/es/dia-de-san-valentin/',
  '/es/navidad/',
];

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
  todayPrefix: string;
  daysLeftSuffix: string;
  oneDayLeftSuffix: string;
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
    privacyNote: 'Privacy: Countelle collects no personal data and sets no tracking cookies.',
    copyright: 'Countelle',
    todayPrefix: 'Today is',
    daysLeftSuffix: 'days remaining',
    oneDayLeftSuffix: 'day remaining',
    weeksLabel: (wholeWeeks, remDays, decimalWeeks) => {
      const wWord = wholeWeeks === 1 ? 'week' : 'weeks';
      const dWord = remDays === 1 ? 'day' : 'days';
      return remDays === 0
        ? `${wholeWeeks} ${wWord} (${decimalWeeks} weeks)`
        : `${wholeWeeks} ${wWord} and ${remDays} ${dWord} (${decimalWeeks} weeks)`;
    },
  },
  fr: {
    langAttr: 'fr',
    intlLocale: 'fr-FR',
    skipToContent: 'Aller au contenu',
    homeLabel: 'Accueil',
    valentinesLabel: 'Saint-Valentin',
    christmasLabel: 'Noël',
    holidays2027Label: '2027 Holidays (EN)',
    navAriaLabel: 'Navigation principale',
    langSwitcherLabel: 'Sélecteur de langue',
    units: {
      days: 'Jours',
      hours: 'Heures',
      minutes: 'Minutes',
      seconds: 'Secondes',
    },
    privacyNote: 'Confidentialité : Countelle ne collecte aucune donnée personnelle et n’utilise aucun cookie publicitaire.',
    copyright: 'Countelle',
    todayPrefix: "Aujourd'hui c'est",
    daysLeftSuffix: 'jours restants',
    oneDayLeftSuffix: 'jour restant',
    weeksLabel: (wholeWeeks, remDays, decimalWeeks) => {
      const wWord = wholeWeeks === 1 ? 'semaine' : 'semaines';
      const dWord = remDays === 1 ? 'jour' : 'jours';
      return remDays === 0
        ? `${wholeWeeks} ${wWord} (${decimalWeeks.replace('.', ',')} semaines)`
        : `${wholeWeeks} ${wWord} et ${remDays} ${dWord} (${decimalWeeks.replace('.', ',')} semaines)`;
    },
  },
  es: {
    langAttr: 'es',
    intlLocale: 'es-ES',
    skipToContent: 'Ir al contenido',
    homeLabel: 'Inicio',
    valentinesLabel: 'San Valentín',
    christmasLabel: 'Navidad',
    holidays2027Label: '2027 Holidays (EN)',
    navAriaLabel: 'Navegación principal',
    langSwitcherLabel: 'Selector de idioma',
    units: {
      days: 'Días',
      hours: 'Horas',
      minutes: 'Minutos',
      seconds: 'Segundos',
    },
    privacyNote: 'Privacidad: Countelle no recopila datos personales ni utiliza cookies de seguimiento.',
    copyright: 'Countelle',
    todayPrefix: 'Hoy es',
    daysLeftSuffix: 'días restantes',
    oneDayLeftSuffix: 'día restante',
    weeksLabel: (wholeWeeks, remDays, decimalWeeks) => {
      const wWord = wholeWeeks === 1 ? 'semana' : 'semanas';
      const dWord = remDays === 1 ? 'día' : 'días';
      return remDays === 0
        ? `${wholeWeeks} ${wWord} (${decimalWeeks} semanas)`
        : `${wholeWeeks} ${wWord} y ${remDays} ${dWord} (${decimalWeeks} semanas)`;
    },
  },
};
