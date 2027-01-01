/**
 * Page directory for /llms.txt. Every sitemap path must appear exactly once
 * (enforced by tests/countdown.test.ts), so new pages cannot be forgotten.
 */
export interface LlmsEntry {
  path: string;
  name: string;
  summary: string;
}

export interface LlmsSection {
  heading: string;
  entries: LlmsEntry[];
}

export const LLMS_SECTIONS: LlmsSection[] = [
  {
    heading: 'Holiday calendars and reference guides',
    entries: [
      { path: '/holidays-2027/', name: '2027 US Holidays Calendar', summary: 'Dates, weekdays, and federal observed days off for every 2027 US federal holiday and major observance.' },
      { path: '/federal-holidays-2027/', name: 'Federal Holidays 2027', summary: 'Official 2027 schedule of all 11 US federal holidays under 5 U.S.C. § 6103, observed dates, and federal office, bank, and USPS closures.' },
      { path: '/2027-bank-mail-stock-market-holidays/', name: '2027 Holiday Closures: Banks, Mail, Stock Market & Federal Offices', summary: 'One table comparing 2027 closures for federal offices, Federal Reserve Banks, USPS, and the NYSE/Nasdaq, with the Saturday and Sunday exceptions.' },
      { path: '/fixed-vs-floating-holidays-explained/', name: 'Fixed vs. Floating Holidays', summary: 'How fixed-date, nth-weekday, and Easter-based holidays are calculated, with possible date ranges and a 2027–2031 table.' },
      { path: '/us-federal-vs-state-holidays/', name: 'US Federal Holidays vs. State Holidays', summary: 'Who federal holidays cover, how states set their own, and examples of state-only holidays with 2027 dates.' },
      { path: '/us-long-weekends-2027/', name: '2027 US Long Weekends and PTO Guide', summary: 'Holiday-by-holiday guide to 2027 US three-day weekends and PTO strategies, including bridging Christmas and New Year for 10 days off with 4 PTO days.' },
      { path: '/holidays-2028/', name: '2028 US Holidays Calendar', summary: '2028 federal holidays and observances, long weekends, the leap day, Election Day 2028, and weekend observed shifts for 2026–2032.' },
      { path: '/federal-holidays-observed-rules/', name: 'US Federal Holidays Observed Rules', summary: 'How 5 U.S.C. § 6103 and Executive Order 11582 move Saturday holidays to Friday and Sunday holidays to Monday.' },
      { path: '/are-banks-open-on-federal-holidays/', name: 'Are Banks Open on Federal Holidays?', summary: '2027 Federal Reserve and stock market holiday schedules, including why banks stay open on the Friday before a Saturday holiday.' },
      { path: '/is-mail-delivered-on-federal-holidays/', name: 'Is Mail Delivered on Federal Holidays?', summary: 'The 2027 USPS holiday schedule and how weekend holidays affect mail service.' },
      { path: '/how-holiday-countdowns-work/', name: 'How Time Zones and DST Affect Holiday Countdowns', summary: 'Calendar days versus remaining hours, 23- and 25-hour DST days, and why countdowns differ between time zones.' },
    ],
  },
  {
    heading: 'Federal holiday countdowns',
    entries: [
      { path: '/new-years-day/', name: "New Year's Day countdown", summary: 'Countdown to January 1 with five-year weekdays and federal observed rules.' },
      { path: '/martin-luther-king-jr-day/', name: 'Martin Luther King Jr. Day countdown', summary: 'Third Monday in January: upcoming dates, closures, and history.' },
      { path: '/presidents-day/', name: "Presidents' Day countdown", summary: "Washington's Birthday, the third Monday in February: upcoming dates and history." },
      { path: '/memorial-day/', name: 'Memorial Day countdown', summary: 'Last Monday in May: upcoming dates, the National Moment of Remembrance, and history.' },
      { path: '/juneteenth/', name: 'Juneteenth countdown', summary: 'June 19: upcoming dates, weekend observed days, and history.' },
      { path: '/independence-day/', name: 'Fourth of July countdown', summary: 'July 4: upcoming dates, weekend observed days, and history.' },
      { path: '/labor-day/', name: 'Labor Day countdown', summary: 'First Monday in September: upcoming dates, closures, and history.' },
      { path: '/columbus-day/', name: "Columbus Day and Indigenous Peoples' Day countdown", summary: 'Second Monday in October: upcoming dates, closures, and both names of the day.' },
      { path: '/veterans-day/', name: 'Veterans Day countdown', summary: 'November 11: weekend observed dates, closures, and Armistice Day history.' },
      { path: '/thanksgiving/', name: 'Thanksgiving countdown', summary: 'Fourth Thursday in November: upcoming dates and calendar history.' },
      { path: '/christmas/', name: 'Christmas countdown', summary: 'Live countdown to December 25.' },
      { path: '/christmas-tree/', name: 'Text Christmas Tree Generator', summary: 'Turn nine short lines into a text Christmas tree poster (1080×1440 PNG) or a shareable link; runs entirely in the browser, nothing stored on a server.' },
      { path: '/new-year-card/', name: '2027 New Year Wish Card Maker', summary: 'Seven short wishes with optional To/From names become a black & gold 2027 New Year poster (1080×1440 PNG) or a shareable link; runs entirely in the browser, nothing stored on a server.' },
    ],
  },
  {
    heading: 'Observance countdowns',
    entries: [
      { path: '/valentines-day/', name: "Valentine's Day countdown", summary: 'Live countdown to February 14.' },
      { path: '/valentine-love-notes/', name: "Valentine's Day Love Notes Capsule", summary: 'Online 3-, 7-, or 14-day love notes countdown that unlocks one digital note per day through February 14, 2027; 3-day version free, no printing or sign-up.' },
      { path: '/14-days-of-love-notes/', name: '14 Days of Love Notes templates', summary: '56 love note templates in Sweet, Funny, Long-Distance, and Date Night Coupons sets, aligned to February 1–14, 2027.' },
      { path: '/couples-quiz/', name: "Valentine's Day Couples Quiz", summary: 'Ten-question quiz scored entirely in the browser that matches a couple to one of four love notes styles and opens a free 3-day Love Notes Capsule with that style; nothing is stored.' },
      { path: '/st-patricks-day/', name: "St. Patrick's Day countdown", summary: 'March 17: upcoming weekdays, parades, and Lent rules.' },
      { path: '/easter/', name: 'Easter countdown', summary: 'Easter Sunday dates calculated with the Gregorian computus.' },
      { path: '/mothers-day/', name: "Mother's Day countdown", summary: 'Second Sunday in May, with international date differences.' },
      { path: '/fathers-day/', name: "Father's Day countdown", summary: 'Third Sunday in June, with history and dates around the world.' },
      { path: '/halloween/', name: 'Halloween countdown', summary: 'October 31: upcoming weekdays, trick-or-treat timing, and history.' },
      { path: '/new-years-eve/', name: "New Year's Eve countdown", summary: 'December 31, including the years when it is the federal observed New Year\'s Day.' },
    ],
  },
  {
    heading: 'French pages (Français)',
    entries: [
      { path: '/fr/', name: 'Accueil Countelle', summary: 'Comptes à rebours de Noël, de la Saint-Valentin et des grandes fêtes.' },
      { path: '/fr/noel/', name: 'Compte à rebours de Noël', summary: 'Jusqu’au 25 décembre.' },
      { path: '/fr/saint-valentin/', name: 'Compte à rebours de la Saint-Valentin', summary: 'Jusqu’au 14 février.' },
      { path: '/fr/jour-de-lan/', name: 'Compte à rebours du Jour de l’An', summary: 'Jusqu’au 1er janvier.' },
      { path: '/fr/confidentialite/', name: 'Politique de confidentialité', summary: 'Version française de la politique de confidentialité et des cookies.' },
      { path: '/fr/jours-feries-2027/', name: 'Jours fériés 2027 en France', summary: 'Les 11 jours fériés de 2027, les ponts, l’Alsace-Moselle et les Outre-mer.' },
      { path: '/fr/sapin-de-noel-texte/', name: 'Générateur de sapin de Noël texte', summary: 'Neuf courtes lignes deviennent un sapin de Noël lumineux : affiche PNG 1080×1440 ou lien à partager, signature « De la part de… » en option.' },
      { path: '/fr/carte-de-voeux-2027/', name: 'Créateur de carte de vœux 2027', summary: 'Sept vœux et un prénom deviennent une affiche noir et or du Nouvel An 2027 : image PNG 1080×1440 ou lien à partager, rien n’est enregistré sur un serveur.' },
      { path: '/fr/capsule-mots-doux-saint-valentin/', name: 'Capsule de mots doux pour la Saint-Valentin', summary: 'Capsule en ligne de 3, 7 ou 14 mots doux : une enveloppe numérique s’ouvre chaque jour jusqu’au 14 février 2027 ; 3 jours gratuits, rien à imprimer.' },
      { path: '/fr/14-jours-de-mots-doux/', name: '14 jours de mots doux', summary: '56 modèles de mots doux (romantiques, complices, à distance, bons pour un rendez-vous) calés sur le 1er–14 février 2027.' },
      { path: '/fr/quiz-couple-saint-valentin/', name: 'Quiz de couple Saint-Valentin', summary: 'Quiz en 10 questions, calculé dans le navigateur, qui associe un couple à l’un des quatre styles de mots doux et ouvre une capsule gratuite de 3 jours dans ce style ; rien n’est enregistré.' },
      { path: '/fr/ponts-2027/', name: 'Ponts 2027 en France', summary: 'Chaque jour férié de 2027 en France, les week-ends prolongés sans poser de jour et les congés ou RTT à poser.' },
    ],
  },
  {
    heading: 'Spanish pages (Español)',
    entries: [
      { path: '/es/', name: 'Inicio Countelle', summary: 'Cuentas regresivas para Navidad, San Valentín y otros festivos.' },
      { path: '/es/navidad/', name: 'Cuenta regresiva para Navidad', summary: 'Hasta el 25 de diciembre.' },
      { path: '/es/dia-de-san-valentin/', name: 'Cuenta regresiva para San Valentín', summary: 'Hasta el 14 de febrero.' },
      { path: '/es/ano-nuevo/', name: 'Cuenta regresiva para Año Nuevo', summary: 'Hasta el 1 de enero.' },
      { path: '/es/dias-festivos-2027/', name: 'Días festivos 2027 en México y España', summary: 'Días de descanso obligatorio en México, fiestas nacionales en España y puentes.' },
      { path: '/es/privacidad/', name: 'Política de privacidad', summary: 'Versión en español de la política de privacidad y cookies.' },
      { path: '/es/arbol-de-navidad-texto/', name: 'Generador de árbol de Navidad de texto', summary: 'Nueve frases cortas se convierten en un árbol de Navidad luminoso: póster PNG de 1080×1440 o enlace para compartir, con firma «De parte de…» opcional.' },
      { path: '/es/tarjeta-ano-nuevo-2027/', name: 'Creador de tarjetas de Año Nuevo 2027', summary: 'Siete deseos y un nombre se convierten en un póster negro y dorado de Año Nuevo 2027: PNG de 1080×1440 o enlace para compartir, sin guardar nada en un servidor.' },
      { path: '/es/capsula-mensajes-san-valentin/', name: 'Cápsula de mensajes de amor para San Valentín', summary: 'Cápsula online de 3, 7 o 14 mensajes: se abre un sobre digital cada día hasta el 14 de febrero de 2027; 3 días gratis, sin imprimir.' },
      { path: '/es/14-dias-de-mensajes-de-amor/', name: '14 días de mensajes de amor', summary: '56 mensajes de amor listos (románticos, divertidos, a distancia y vales para citas) para el 1 al 14 de febrero de 2027.' },
      { path: '/es/test-pareja-san-valentin/', name: 'Test de pareja de San Valentín', summary: 'Test de 10 preguntas, calculado en el navegador, que asocia a una pareja con uno de los cuatro estilos de mensajes de amor y abre una cápsula gratis de 3 días en ese estilo; no se guarda nada.' },
      { path: '/es/puentes-2027/', name: 'Puentes 2027 en México y España', summary: 'Cada puente de 2027, cuántos días libres da y cuántos días de vacaciones hay que pedir.' },
    ],
  },
  {
    heading: 'Optional',
    entries: [
      { path: '/', name: 'Countelle home', summary: 'Featured countdown and links to every holiday page.' },
      { path: '/about/', name: 'About Countelle', summary: 'How dates are calculated and verified.' },
      { path: '/contact/', name: 'Contact', summary: 'Corrections and feedback: contact@countelle.com.' },
      { path: '/disclaimer/', name: 'Disclaimer', summary: 'Countelle is independent and not a government source.' },
      { path: '/authors/', name: 'Who Runs Countelle', summary: 'Run by Peter, an independent developer; pages are drafted with AI assistance and checked by Peter.' },
      { path: '/methodology/', name: 'Methodology', summary: 'The rules, sources, and automated checks behind every date and countdown.' },
      { path: '/guides/', name: 'All holiday guides', summary: 'Directory of every Countelle calendar, rules guide, and international edition.' },
      { path: '/faq/', name: 'FAQ', summary: 'Short answers about countdown timing, time zones, holiday dates, and the site.' },
      { path: '/privacy/', name: 'Privacy Policy', summary: 'Data collection and cookies.' },
      { path: '/terms/', name: 'Terms of Use', summary: 'Terms for using the site.' },
    ],
  },
];
