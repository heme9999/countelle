import type { Holiday2027 } from './holidays2027';
import {
  RULE_HOLIDAYS,
  computeFederalObservedDate,
  computeGregorianEaster,
  computeHolidayRuleDate,
  computeNthWeekdayOfMonth,
  type PlainDateParts,
  type RuleHolidayKey,
} from '../lib/countdown';
import {
  COLUMBUS_DAY_ROUTE,
  EASTER_ROUTE,
  FATHERS_DAY_ROUTE,
  HALLOWEEN_ROUTE,
  INDEPENDENCE_DAY_ROUTE,
  JUNETEENTH_ROUTE,
  LABOR_DAY_ROUTE,
  MEMORIAL_DAY_ROUTE,
  MLK_DAY_ROUTE,
  MOTHERS_DAY_ROUTE,
  NEW_YEARS_EVE_ROUTE,
  PRESIDENTS_DAY_ROUTE,
  ST_PATRICKS_DAY_ROUTE,
  THANKSGIVING_ROUTE,
  TRILINGUAL_ROUTES,
  VETERANS_DAY_ROUTE,
} from '../lib/i18n';

export type HolidayEntry = Holiday2027;

const YEAR = 2028;

function toUtc(parts: PlainDateParts): Date {
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day, 12, 0, 0));
}

function longDate(parts: PlainDateParts): string {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(toUtc(parts));
}

function weekdayName(parts: PlainDateParts): string {
  return new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' }).format(toUtc(parts));
}

function entry(
  name: string,
  parts: PlainDateParts,
  category: HolidayEntry['category'],
  rule: string,
  href?: string,
): HolidayEntry {
  const mm = String(parts.month).padStart(2, '0');
  const dd = String(parts.day).padStart(2, '0');
  const item: HolidayEntry = {
    isoDate: `${parts.year}-${mm}-${dd}`,
    name,
    weekday: weekdayName(parts),
    formattedDate: longDate(parts),
    category,
    rule,
  };
  if (href) item.href = href;
  if (category === 'Federal') {
    const observed = computeFederalObservedDate(parts);
    if (observed !== parts) {
      item.observedNote = `Federal observed: ${weekdayName(observed)}, ${longDate(observed)}`;
    }
  }
  return item;
}

function rule(key: RuleHolidayKey): PlainDateParts {
  return computeHolidayRuleDate(RULE_HOLIDAYS[key].rule, YEAR);
}

/** Election Day: the Tuesday after the first Monday in November. */
export function computeElectionDay(year: number): PlainDateParts {
  const firstMonday = computeNthWeekdayOfMonth(year, 11, 1, 1);
  return { year, month: 11, day: firstMonday.day + 1 };
}

export const HOLIDAYS_2028: readonly HolidayEntry[] = [
  entry("New Year's Day", { year: YEAR, month: 1, day: 1 }, 'Federal', 'Fixed: January 1', TRILINGUAL_ROUTES.newYear.en),
  entry('Martin Luther King Jr. Day', rule('mlk-day'), 'Federal', 'Third Monday in January', MLK_DAY_ROUTE),
  entry("Valentine's Day", { year: YEAR, month: 2, day: 14 }, 'Observance', 'Fixed: February 14', TRILINGUAL_ROUTES.valentines.en),
  entry("Presidents' Day", rule('presidents-day'), 'Federal', 'Third Monday in February', PRESIDENTS_DAY_ROUTE),
  entry("St. Patrick's Day", rule('st-patricks-day'), 'Observance', 'Fixed: March 17', ST_PATRICKS_DAY_ROUTE),
  entry('Easter Sunday', computeGregorianEaster(YEAR), 'Observance', 'First Sunday after the paschal full moon', EASTER_ROUTE),
  entry("Mother's Day", computeNthWeekdayOfMonth(YEAR, 5, 0, 2), 'Observance', 'Second Sunday in May', MOTHERS_DAY_ROUTE),
  entry('Memorial Day', rule('memorial-day'), 'Federal', 'Last Monday in May', MEMORIAL_DAY_ROUTE),
  entry("Father's Day", rule('fathers-day'), 'Observance', 'Third Sunday in June', FATHERS_DAY_ROUTE),
  entry('Juneteenth National Independence Day', rule('juneteenth'), 'Federal', 'Fixed: June 19', JUNETEENTH_ROUTE),
  entry('Independence Day', rule('independence-day'), 'Federal', 'Fixed: July 4', INDEPENDENCE_DAY_ROUTE),
  entry('Labor Day', rule('labor-day'), 'Federal', 'First Monday in September', LABOR_DAY_ROUTE),
  entry('Columbus Day / Indigenous Peoples’ Day', rule('columbus-day'), 'Federal', 'Second Monday in October', COLUMBUS_DAY_ROUTE),
  entry('Halloween', rule('halloween'), 'Observance', 'Fixed: October 31', HALLOWEEN_ROUTE),
  entry('Election Day', computeElectionDay(YEAR), 'Observance', 'Tuesday after the first Monday in November'),
  entry('Veterans Day', rule('veterans-day'), 'Federal', 'Fixed: November 11', VETERANS_DAY_ROUTE),
  entry('Thanksgiving Day', computeNthWeekdayOfMonth(YEAR, 11, 4, 4), 'Federal', 'Fourth Thursday in November', THANKSGIVING_ROUTE),
  entry('Christmas Day', { year: YEAR, month: 12, day: 25 }, 'Federal', 'Fixed: December 25', TRILINGUAL_ROUTES.christmas.en),
  entry("New Year's Eve", rule('new-years-eve'), 'Observance', 'Fixed: December 31', NEW_YEARS_EVE_ROUTE),
];

export interface ObservedShiftRow {
  year: number;
  holiday: string;
  actual: string;
  observed: string;
}

const FIXED_FEDERAL: { name: string; month: number; day: number }[] = [
  { name: "New Year's Day", month: 1, day: 1 },
  { name: 'Juneteenth', month: 6, day: 19 },
  { name: 'Independence Day', month: 7, day: 4 },
  { name: 'Veterans Day', month: 11, day: 11 },
  { name: 'Christmas Day', month: 12, day: 25 },
];

/** Every fixed-date federal holiday in the given years that lands on a weekend, with its observed date. */
export function getWeekendObservedShifts(fromYear: number, toYear: number): ObservedShiftRow[] {
  const rows: ObservedShiftRow[] = [];
  for (let year = fromYear; year <= toYear; year++) {
    for (const h of FIXED_FEDERAL) {
      const parts = { year, month: h.month, day: h.day };
      const observed = computeFederalObservedDate(parts);
      if (observed === parts) continue;
      rows.push({
        year,
        holiday: h.name,
        actual: `${weekdayName(parts)}, ${longDate(parts)}`,
        observed: `${weekdayName(observed)}, ${longDate(observed)}`,
      });
    }
  }
  return rows;
}
