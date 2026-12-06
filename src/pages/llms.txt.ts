import type { APIRoute } from 'astro';
import { HOLIDAYS_2027 } from '../data/holidays2027';
import { HOLIDAYS_2028, getWeekendObservedShifts, type HolidayEntry } from '../data/holidays2028';
import { LLMS_SECTIONS } from '../data/llmsDirectory';
import { SITE_ORIGIN } from '../lib/i18n';

function holidayLine(item: HolidayEntry): string {
  const kind = item.category === 'Federal' ? 'US federal holiday' : 'observance (not a federal holiday)';
  const observed = item.observedNote ? `; ${item.observedNote}` : '';
  return `- ${item.name}: ${item.weekday}, ${item.formattedDate} — ${kind}; rule: ${item.rule}${observed}`;
}

export const GET: APIRoute = () => {
  const shifts = getWeekendObservedShifts(2026, 2032).map(
    (row) => `- ${row.year} ${row.holiday}: falls on ${row.actual}; federal observed day off ${row.observed}`,
  );

  const directory = LLMS_SECTIONS.map((section) =>
    [
      `## ${section.heading}`,
      '',
      ...section.entries.map((e) => `- [${e.name}](${SITE_ORIGIN}${e.path}): ${e.summary}`),
    ].join('\n'),
  );

  const body = [
    '# Countelle',
    '',
    '> Countelle is an independent holiday countdown and calendar reference for US federal holidays and major observances, with English, French, and Spanish pages. Every date is calculated from its legal or calendar rule (5 U.S.C. § 6103 for federal holidays, the Gregorian computus for Easter) rather than copied from other calendars. Countdowns run to midnight in the visitor\'s local time zone.',
    '',
    'Key rules used on every page:',
    '',
    '- US federal weekend rule (5 U.S.C. § 6103(b), Executive Order 11582): a federal holiday that falls on a Saturday is observed on the preceding Friday; one that falls on a Sunday is observed on the following Monday.',
    '- The Federal Reserve Banks stay open on the Friday before a Saturday holiday and close on the Monday after a Sunday holiday.',
    '- Observances such as Easter, Mother\'s Day, Father\'s Day, Halloween, and Election Day are not federal holidays.',
    '- 2027 has twelve federal observed days off, because Friday, December 31, 2027 is the observed holiday for New Year\'s Day 2028 (a Saturday). 2028 has only ten federal days off inside the calendar year.',
    '',
    'Countelle is not a government source. For official schedules, see the US Office of Personnel Management (opm.gov), the Federal Reserve (federalreserve.gov), and the New York Stock Exchange (nyse.com).',
    '',
    '## 2027 US holidays',
    '',
    ...HOLIDAYS_2027.map(holidayLine),
    '',
    '## 2028 US holidays',
    '',
    ...HOLIDAYS_2028.map(holidayLine),
    '',
    '## Federal holidays falling on weekends, 2026–2032',
    '',
    ...shifts,
    '',
    directory.join('\n\n'),
    '',
  ].join('\n');

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
