import { LOCALE_COPY, SITE_ORIGIN, TRILINGUAL_ROUTES, type Locale } from './i18n';

export const PUBLISHER_ORGANIZATION = {
  '@type': 'Organization',
  name: 'Countelle',
  url: `${SITE_ORIGIN}${TRILINGUAL_ROUTES.home.en}`,
  logo: {
    '@type': 'ImageObject',
    url: `${SITE_ORIGIN}/apple-touch-icon.png`,
    width: 180,
    height: 180,
  },
} as const;

export function buildOrganizationSchema(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    ...PUBLISHER_ORGANIZATION,
  };
}

export function buildWebsiteSchema(
  locale: Locale,
  inLanguage: string | string[],
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Countelle',
    url: `${SITE_ORIGIN}${TRILINGUAL_ROUTES.home[locale]}`,
    inLanguage,
    publisher: PUBLISHER_ORGANIZATION,
  };
}

export function buildBreadcrumbSchema(
  locale: Locale,
  currentName: string,
  currentPath: string,
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: LOCALE_COPY[locale].homeLabel,
        item: `${SITE_ORIGIN}${TRILINGUAL_ROUTES.home[locale]}`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: currentName,
        item: `${SITE_ORIGIN}${currentPath}`,
      },
    ],
  };
}
