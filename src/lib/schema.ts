import type { Holiday2027 } from '../data/holidays2027';
import { LOCALE_COPY, SITE_ORIGIN, TRILINGUAL_ROUTES, type Locale } from './i18n';

export const PUBLISHER_ORGANIZATION = {
  '@type': 'Organization',
  name: 'Countelle',
  url: `${SITE_ORIGIN}${TRILINGUAL_ROUTES.home.en}`,
  logo: {
    '@type': 'ImageObject',
    url: `${SITE_ORIGIN}/logo.png`,
    width: 512,
    height: 512,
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

export function buildHolidayItemListSchema(
  holidays: readonly Holiday2027[],
  listName: string,
  pagePath: string,
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: listName,
    url: `${SITE_ORIGIN}${pagePath}`,
    numberOfItems: holidays.length,
    itemListElement: holidays.map((holiday, index) => {
      const descriptionParts = [
        `${holiday.weekday}, ${holiday.formattedDate}`,
        holiday.category,
        holiday.rule,
      ];
      if (holiday.observedNote) {
        descriptionParts.push(holiday.observedNote);
      }
      const item: Record<string, unknown> = {
        '@type': 'ListItem',
        position: index + 1,
        name: holiday.name,
        description: descriptionParts.join(' · '),
      };
      if (holiday.href) {
        item.url = `${SITE_ORIGIN}${holiday.href}`;
      }
      return item;
    }),
  };
}

/**
 * Plain WebPage node (or a WebPage subtype) for pages whose only other JSON-LD is a BreadcrumbList / WebSite, so
 * they can carry a valid `dateModified` (taken from SITEMAP_LASTMOD via lastmodFor).
 */
export function buildWebPageSchema(options: {
  type?: 'WebPage' | 'AboutPage' | 'ContactPage' | 'CollectionPage';
  name: string;
  path: string;
  locale: Locale;
  dateModified: string;
}): Record<string, unknown> {
  const { type = 'WebPage', name, path, locale, dateModified } = options;
  return {
    '@context': 'https://schema.org',
    '@type': type,
    name,
    url: `${SITE_ORIGIN}${path}`,
    inLanguage: locale,
    isPartOf: { '@type': 'WebSite', name: 'Countelle', url: `${SITE_ORIGIN}${TRILINGUAL_ROUTES.home[locale]}` },
    publisher: PUBLISHER_ORGANIZATION,
    dateModified,
  };
}
