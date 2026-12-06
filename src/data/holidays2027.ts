import {
  EASTER_ROUTE,
  MOTHERS_DAY_ROUTE,
  THANKSGIVING_ROUTE,
  TRILINGUAL_ROUTES,
} from '../lib/i18n';

export interface Holiday2027 {
  isoDate: string;
  name: string;
  weekday: string;
  formattedDate: string;
  category: 'Federal' | 'Observance';
  rule: string;
  observedNote?: string;
  href?: string;
}

export const HOLIDAYS_2027: readonly Holiday2027[] = [
  {
    isoDate: '2027-01-01',
    name: "New Year's Day",
    weekday: 'Friday',
    formattedDate: 'January 1, 2027',
    category: 'Federal',
    rule: 'Fixed: January 1',
    href: TRILINGUAL_ROUTES.newYear.en,
  },
  {
    isoDate: '2027-01-18',
    name: 'Martin Luther King Jr. Day',
    weekday: 'Monday',
    formattedDate: 'January 18, 2027',
    category: 'Federal',
    rule: 'Third Monday in January',
  },
  {
    isoDate: '2027-02-14',
    name: "Valentine's Day",
    weekday: 'Sunday',
    formattedDate: 'February 14, 2027',
    category: 'Observance',
    rule: 'Fixed: February 14',
    href: TRILINGUAL_ROUTES.valentines.en,
  },
  {
    isoDate: '2027-02-15',
    name: "Presidents' Day",
    weekday: 'Monday',
    formattedDate: 'February 15, 2027',
    category: 'Federal',
    rule: 'Third Monday in February',
  },
  {
    isoDate: '2027-03-17',
    name: "St. Patrick's Day",
    weekday: 'Wednesday',
    formattedDate: 'March 17, 2027',
    category: 'Observance',
    rule: 'Fixed: March 17',
  },
  {
    isoDate: '2027-03-28',
    name: 'Easter Sunday',
    weekday: 'Sunday',
    formattedDate: 'March 28, 2027',
    category: 'Observance',
    rule: 'First Sunday after the paschal full moon',
    href: EASTER_ROUTE,
  },
  {
    isoDate: '2027-05-09',
    name: "Mother's Day",
    weekday: 'Sunday',
    formattedDate: 'May 9, 2027',
    category: 'Observance',
    rule: 'Second Sunday in May',
    href: MOTHERS_DAY_ROUTE,
  },
  {
    isoDate: '2027-05-31',
    name: 'Memorial Day',
    weekday: 'Monday',
    formattedDate: 'May 31, 2027',
    category: 'Federal',
    rule: 'Last Monday in May',
  },
  {
    isoDate: '2027-06-19',
    name: 'Juneteenth National Independence Day',
    weekday: 'Saturday',
    formattedDate: 'June 19, 2027',
    category: 'Federal',
    rule: 'Fixed: June 19',
    observedNote: 'Federal observed: Friday, June 18',
  },
  {
    isoDate: '2027-06-20',
    name: "Father's Day",
    weekday: 'Sunday',
    formattedDate: 'June 20, 2027',
    category: 'Observance',
    rule: 'Third Sunday in June',
  },
  {
    isoDate: '2027-07-04',
    name: 'Independence Day',
    weekday: 'Sunday',
    formattedDate: 'July 4, 2027',
    category: 'Federal',
    rule: 'Fixed: July 4',
    observedNote: 'Federal observed: Monday, July 5',
  },
  {
    isoDate: '2027-09-06',
    name: 'Labor Day',
    weekday: 'Monday',
    formattedDate: 'September 6, 2027',
    category: 'Federal',
    rule: 'First Monday in September',
  },
  {
    isoDate: '2027-10-11',
    name: 'Columbus Day / Indigenous Peoples’ Day',
    weekday: 'Monday',
    formattedDate: 'October 11, 2027',
    category: 'Federal',
    rule: 'Second Monday in October',
  },
  {
    isoDate: '2027-10-31',
    name: 'Halloween',
    weekday: 'Sunday',
    formattedDate: 'October 31, 2027',
    category: 'Observance',
    rule: 'Fixed: October 31',
  },
  {
    isoDate: '2027-11-11',
    name: 'Veterans Day',
    weekday: 'Thursday',
    formattedDate: 'November 11, 2027',
    category: 'Federal',
    rule: 'Fixed: November 11',
  },
  {
    isoDate: '2027-11-25',
    name: 'Thanksgiving Day',
    weekday: 'Thursday',
    formattedDate: 'November 25, 2027',
    category: 'Federal',
    rule: 'Fourth Thursday in November',
    href: THANKSGIVING_ROUTE,
  },
  {
    isoDate: '2027-12-25',
    name: 'Christmas Day',
    weekday: 'Saturday',
    formattedDate: 'December 25, 2027',
    category: 'Federal',
    rule: 'Fixed: December 25',
    observedNote: 'Federal observed: Friday, December 24',
    href: TRILINGUAL_ROUTES.christmas.en,
  },
  {
    isoDate: '2027-12-31',
    name: "New Year's Day 2028 (observed)",
    weekday: 'Friday',
    formattedDate: 'December 31, 2027',
    category: 'Federal',
    rule: 'Observed: January 1, 2028 falls on a Saturday',
    observedNote: 'Federal observed holiday for Saturday, January 1, 2028',
  },
];
