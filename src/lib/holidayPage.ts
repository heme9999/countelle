import { CONTENT_REVIEWED_ISO } from './editorial';
import {
  RULE_HOLIDAYS,
  computeCountdown,
  computeFederalObservedDate,
  formatPlainDate,
  getBuildReferenceDate,
  getUpcomingRuleHolidayYears,
  getWeekdayName,
  resolveHolidayRuleTarget,
  type HolidayYearRow,
  type PlainDateParts,
  type RuleHolidayKey,
} from './countdown';
import { LOCALE_COPY, SITE_ORIGIN } from './i18n';
import { PUBLISHER_ORGANIZATION, buildBreadcrumbSchema } from './schema';

interface FaqItem {
  question: string;
  answer: string;
}

export interface RuleHolidayPageData {
  target: PlainDateParts;
  /** e.g. "Monday, January 18, 2027" */
  nextDateText: string;
  /** e.g. "January 18, 2027" */
  nextDateShort: string;
  nextWeekday: string;
  daysRemainingText: string;
  weeksText: string;
  upcomingYears: HolidayYearRow[];
  firstTableYear: number;
  lastTableYear: number;
  /** Federal observed date when the next occurrence falls on a weekend, else null. */
  observedText: string | null;
  jsonLd: Record<string, unknown>[];
}

export function buildRuleHolidayPage(options: {
  key: RuleHolidayKey;
  route: string;
  appName: string;
  breadcrumbName: string;
  faqs: readonly FaqItem[];
}): RuleHolidayPageData {
  const { key, route, appName, breadcrumbName, faqs } = options;
  const holiday = RULE_HOLIDAYS[key];
  const buildNow = getBuildReferenceDate();
  const target = resolveHolidayRuleTarget(holiday.rule, buildNow);
  const snap = computeCountdown(target, buildNow);
  const copy = LOCALE_COPY.en;

  const observed = holiday.federal ? computeFederalObservedDate(target) : target;
  const observedText = observed === target ? null : formatPlainDate(observed, 'en');

  const upcomingYears = getUpcomingRuleHolidayYears(key, target.year, 5, 'en');

  const webAppSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: appName,
    url: `${SITE_ORIGIN}${route}`,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'All',
    publisher: PUBLISHER_ORGANIZATION,
    dateModified: CONTENT_REVIEWED_ISO,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  };

  return {
    target,
    nextDateText: formatPlainDate(target, 'en'),
    nextDateShort: new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(target.year, target.month - 1, target.day, 12, 0, 0))),
    nextWeekday: getWeekdayName(target, 'en'),
    daysRemainingText: copy.daysRemainingLabel(snap.calendarDays),
    weeksText: copy.weeksLabel(snap.wholeWeeks, snap.remainingDaysAfterWeeks, snap.decimalWeeks),
    upcomingYears,
    firstTableYear: target.year,
    lastTableYear: target.year + upcomingYears.length - 1,
    observedText,
    jsonLd: [webAppSchema, faqSchema, buildBreadcrumbSchema('en', breadcrumbName, route)],
  };
}
