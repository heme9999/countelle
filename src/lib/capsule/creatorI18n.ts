/**
 * Copy for the Love Notes Capsule creator (src/components/CapsuleCreatorTool.astro) in EN / FR / ES.
 * EN values are the exact strings the English page shipped with. FR addresses the author as "vous";
 * ES uses "tú". `{price}` becomes a live <span data-price>, `{badge}` the "Full Unlock" pill, and other
 * `{name}` placeholders are filled as plain text (never HTML).
 */
import type { CapsuleLocale } from './types';

export interface CreatorRuntimeUi {
  weekdays: string[];
  months: string[];
  dateFormat: string;
  countdown: { many: string; one: string; today: string; passed: string; tail: string };
  replaceConfirm: string;
  badge: string;
  themeNames: Record<string, string>;
  premiumTheme: string;
  reasonDays: string;
  reasonSongs: string;
  reasonCoupons: string;
  reasonSlug: string;
  reasonPin: string;
  reasonSep: string;
  dayLabel: string;
  titleOptional: string;
  note: string;
  songLabel: string;
  songPlaceholder: string;
  couponLabel: string;
  couponPlaceholder: string;
  why: string;
  presetAdded: string;
  songInvalid: string;
  slugFallback: string;
  slugLength: string;
  slugPattern: string;
  slugReserved: string;
  pinInvalid: string;
  keepsakeFor: string;
  you: string;
  withLove: string;
  previewEmpty: string;
  previewLink: string;
  pinProtected: string;
  previewPaid: string;
  coupon: string;
  songOk: string;
  songBad: string;
  namesMissing: string;
  firstThreeMissing: string;
  createFailed: string;
  rateLimited: string;
  copied: string;
  copyPrompt: string;
  yourLink: string;
  slugDefault: string;
  pinUseFour: string;
  creating: string;
  savingCheckout: string;
  checkoutUnavailable: string;
  checkoutFailed: string;
  copyAllFallback: string;
  nativeShareTitle: string;
  nativeShareText: string;
  allStarted: string;
  /** Preview envelopes / keepsake card are tappable and jump to the matching note editor. */
  previewTapHint: string;
  previewEditAria: string;
  editingDay: string;
  keepsakeEditing: string;
  /** Network failure on create / checkout: nothing is lost, the button is usable again. */
  networkError: string;
  /** Back from Creem without paying (bfcache or a fresh load with a saved draft). */
  checkoutReturned: string;
  resumeRestored: string;
}

export interface CreatorUi {
  durations: Record<'3' | '7' | '14', { title: string; sub: string }>;
  pastStart: string;
  step1: string;
  step2: string;
  step3: string;
  step4: string;
  themes: Record<string, string>;
  themeFree: string;
  themePaid: string;
  sender: string;
  recipient: string;
  autofillLabel: string;
  autofillHint: string;
  step4Hint: string;
  slugLabel: string;
  slugPlaceholder: string;
  slugHint: string;
  pinLabel: string;
  pinHint: string;
  previewBtn: string;
  freeBtn: string;
  unlockBtn: string;
  unlockTitle: string;
  unlockList: string[];
  keepsakeNote: string;
  termsNote: string;
  termsLink: string;
  keepsakeAria: string;
  keepsakeEditAria: string;
  keepsakeDate: string;
  keepsakeTitle: string;
  keepsakeMsg: string;
  keepsakeCoupon: string;
  keepsakeSign: string;
  keepsakeCaption: string;
  resultTitle: string;
  resultStrong: string;
  resultRest: string;
  sendNotice: string;
  passNotice: string;
  shareLabel: string;
  shareHint: string;
  copyLink: string;
  nativeShare: string;
  whatsapp: string;
  sms: string;
  ics: string;
  manageLabel: string;
  manageHint: string;
  recoveryLabel: string;
  recoveryHint: string;
  copyAll: string;
  emailBackup: string;
  resumeText: string;
  resumeBtn: string;
  resumeDismiss: string;
  rt: CreatorRuntimeUi;
}

const NBSP = ' ';

export const CAPSULE_CREATOR_UI: Record<CapsuleLocale, CreatorUi> = {
  en: {
    durations: {
      '3': { title: '3 Days · Free', sub: "Fri, Feb 12 – Sun, Feb 14, 2027 (Valentine's weekend)" },
      '7': { title: '7 Days · Full Unlock (${price})', sub: 'Mon, Feb 8 – Sun, Feb 14, 2027' },
      '14': { title: '14 Days · Full Unlock (${price})', sub: 'Mon, Feb 1 – Sun, Feb 14, 2027' },
    },
    pastStart: 'Past its start date',
    step1: 'Step 1 — Choose how many days',
    step2: 'Step 2 — Pick a theme',
    step3: 'Step 3 — Names and notes',
    step4: 'Step 4 — Custom link and PIN (optional)',
    themes: { 'classic-cream': 'Classic Cream', 'midnight-gold': 'Midnight Gold', 'blush-wax': 'Blush Wax', 'vintage-rose': 'Vintage Rose' },
    themeFree: 'Free',
    themePaid: 'Included in ${price} Unlock',
    sender: 'Your name',
    recipient: "Your partner's name",
    autofillLabel: 'One-click Auto-Fill',
    autofillHint:
      'Auto-Fill writes every note for you, matched to the length you chose. Edit any word before you save. Each note can also carry a song link and a date-night coupon ({badge}).',
    step4Hint: '{badge} Try them now — the preview shows exactly what your partner will see.',
    slugLabel: 'Custom link: countelle.com/c/…',
    slugPlaceholder: 'your-names',
    slugHint: '3–40 lowercase letters, numbers, or hyphens, for example /c/sam-and-alex.',
    pinLabel: '4-Digit PIN for your partner',
    pinHint: 'Your partner types this before the envelopes open.',
    previewBtn: 'Preview envelopes',
    freeBtn: 'Generate Free Capsule Link',
    unlockBtn: 'Preview & Unlock Full Capsule — ${price}',
    unlockTitle: 'Full Unlock — ${price} one-time',
    unlockList: [
      '7- or 14-day capsule',
      'All four themes, no Countelle badge',
      'Song Link (Spotify/YouTube) and Date Night Coupon on every note',
      'Custom link (/c/your-names) and 4-Digit PIN',
      'Printable 300-DPI Keepsake Cards (A4, print or save as PDF)',
    ],
    keepsakeNote: 'Printable A4 keepsake cards are unlocked on your manage/edit page right after checkout—print or save as PDF anytime.',
    termsNote: 'No subscription. Payments by Creem; 14-day refund policy in the {terms}.',
    termsLink: 'terms',
    keepsakeAria: 'Thumbnail of a printable keepsake card',
    keepsakeEditAria: 'Keepsake card preview: edit the note it shows',
    keepsakeDate: 'Day 3 · Sun, Feb 14',
    keepsakeTitle: "Happy Valentine's Day",
    keepsakeMsg: 'No note could ever hold all of it, so here is the short version: it is you.',
    keepsakeCoupon: 'Coupon: one date night planned by me',
    keepsakeSign: 'With love, you',
    keepsakeCaption: 'Printable 300-DPI Keepsake Card',
    resultTitle: 'Your capsule is ready',
    resultStrong: 'Save these three things now.',
    resultRest: 'There are no accounts, so the manage link and recovery code are the only way to edit later.',
    sendNotice: 'Send this link to your partner yourself — Countelle does not email or text it.',
    passNotice: 'Save your edit passcode somewhere safe; it cannot be recovered.',
    shareLabel: 'Share Link',
    shareHint: '— send this to your partner',
    copyLink: 'Copy Link',
    nativeShare: 'Share…',
    whatsapp: 'WhatsApp',
    sms: 'SMS',
    ics: 'Add Reminders (.ics)',
    manageLabel: 'Manage Link',
    manageHint: '— private, for you only',
    recoveryLabel: '3-Word Recovery Code',
    recoveryHint: '— your passcode for editing on any device',
    copyAll: '1-Click Copy All',
    emailBackup: 'Email Backup to Myself',
    resumeText: 'You have a saved draft from your last visit (checkout was not finished). Nothing was charged.',
    resumeBtn: 'Resume saved draft',
    resumeDismiss: 'Start fresh',
    rt: {
      weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      dateFormat: '{weekday}, {month} {day}',
      countdown: {
        many: "{n} days until Valentine's Day{tail}",
        one: "1 day until Valentine's Day{tail}",
        today: "Today is Valentine's Day — every 2027 capsule has already started.",
        passed: "Valentine's Day 2027 has passed — every 2027 capsule has already started.",
        tail: ' — start by Feb 1 for 14-day, Feb 8 for 7-day, or Feb 12 for 3-day.',
      },
      replaceConfirm: 'Replace your existing notes with this preset?',
      badge: 'Full Unlock (${price})',
      themeNames: { 'midnight-gold': 'Midnight Gold theme', 'blush-wax': 'Blush Wax theme', 'vintage-rose': 'Vintage Rose theme' },
      premiumTheme: 'premium theme',
      reasonDays: '{n} days',
      reasonSongs: 'song links',
      reasonCoupons: 'date-night coupons',
      reasonSlug: 'custom link',
      reasonPin: '4-digit PIN',
      reasonSep: ', ',
      dayLabel: 'Day {day} · {date}',
      titleOptional: 'Title (optional)',
      note: 'Note',
      songLabel: 'Song Link (Spotify/YouTube)',
      songPlaceholder: 'https://open.spotify.com/…',
      couponLabel: 'Date Night Coupon',
      couponPlaceholder: 'Good for one movie night…',
      why: 'Full Unlock (${price}) because you chose: {reasons}. You can preview everything before paying.',
      presetAdded: '{label} notes added for {n} days. Edit anything you like.',
      songInvalid: 'Day {day}: song links must be https Spotify or YouTube links.',
      slugFallback: 'Choose a different custom link.',
      slugLength: 'Custom link must be 3–40 characters.',
      slugPattern: 'Use lowercase letters, numbers, and single hyphens (not at the start or end).',
      slugReserved: 'That custom link is reserved.',
      pinInvalid: 'The PIN must be exactly 4 digits.',
      keepsakeFor: 'For {name}',
      you: 'you',
      withLove: 'With love, {name}',
      previewEmpty: 'Write a note or use Auto-Fill to see a preview.',
      previewLink: 'Link: countelle.com/c/{slug}',
      pinProtected: 'PIN protected',
      previewPaid: 'Full Unlock preview ({reasons})',
      coupon: 'Date-night coupon: {text}',
      songOk: '♫ Play our song',
      songBad: '♫ Song link must be Spotify or YouTube (https)',
      namesMissing: 'Add both names in step 3 first.',
      firstThreeMissing: 'Write at least one of the first three notes (or use Auto-Fill).',
      createFailed: 'Could not create the capsule. Please try again.',
      rateLimited: 'Too many capsules created. Please try again later.',
      copied: 'Copied!',
      copyPrompt: 'Copy this:',
      yourLink: 'Your link: countelle.com/c/{slug}',
      slugDefault: 'your-names',
      pinUseFour: 'Use exactly 4 digits.',
      creating: 'Creating your capsule…',
      savingCheckout: 'Saving your draft and opening secure checkout…',
      checkoutUnavailable: 'Checkout is temporarily unavailable. Your draft is saved — open your manage link later to unlock it.',
      checkoutFailed: 'Checkout could not start. Your draft is saved — open your manage link to try again.',
      copyAllFallback: 'Manage link: {manage}\n3-word recovery code: {code}',
      nativeShareTitle: 'A Love Notes Capsule for you',
      nativeShareText: "I made you a Valentine's Day love notes capsule.",
      allStarted: "Every 2027 capsule has already started, so new capsules can't be created.",
      previewTapHint: 'Tap to edit',
      previewEditAria: 'Edit Day {day} note',
      editingDay: 'Editing Day {day} note.',
      keepsakeEditing: 'Editing the note shown on the keepsake card.',
      networkError: 'Connection lost. Your notes are still here — tap again to retry.',
      checkoutReturned: 'Checkout was not completed, so nothing was charged. Your draft is still here — tap the unlock button to try again.',
      resumeRestored: 'Your saved draft is back. Review it, then tap the unlock button to continue to checkout.',
    },
  },
  fr: {
    durations: {
      '3': { title: '3 jours · Gratuit', sub: 'Du ven. 12 au dim. 14 février 2027 (le week-end de la Saint-Valentin)' },
      '7': { title: `7 jours · Version complète ({price}${NBSP}$)`, sub: 'Du lun. 8 au dim. 14 février 2027' },
      '14': { title: `14 jours · Version complète ({price}${NBSP}$)`, sub: 'Du lun. 1er au dim. 14 février 2027' },
    },
    pastStart: 'Date de départ dépassée',
    step1: 'Étape 1 — Choisissez la durée',
    step2: 'Étape 2 — Choisissez un thème',
    step3: 'Étape 3 — Les prénoms et les mots doux',
    step4: 'Étape 4 — Lien personnalisé et code (facultatif)',
    themes: { 'classic-cream': 'Crème classique', 'midnight-gold': 'Nuit dorée', 'blush-wax': 'Cire rosée', 'vintage-rose': 'Rose ancienne' },
    themeFree: 'Gratuit',
    themePaid: `Inclus dans la version complète à {price}${NBSP}$`,
    sender: 'Votre prénom',
    recipient: 'Le prénom de votre moitié',
    autofillLabel: 'Remplissage automatique en un clic',
    autofillHint:
      'Le remplissage automatique rédige tous les mots doux à votre place, selon la durée choisie. Retouchez chaque phrase avant d’enregistrer. Chaque mot peut aussi contenir un lien vers une chanson et un bon pour un rendez-vous ({badge}).',
    step4Hint: '{badge} Essayez-les dès maintenant : l’aperçu montre exactement ce que verra votre moitié.',
    slugLabel: `Lien personnalisé${NBSP}: countelle.com/c/…`,
    slugPlaceholder: 'vos-prenoms',
    slugHint: 'De 3 à 40 lettres minuscules, chiffres ou tirets, par exemple /c/lea-et-hugo.',
    pinLabel: 'Code à 4 chiffres pour votre moitié',
    pinHint: 'Votre moitié le saisit avant d’ouvrir les enveloppes.',
    previewBtn: 'Aperçu des enveloppes',
    freeBtn: 'Créer mon lien gratuit',
    unlockBtn: `Aperçu et déblocage de la capsule complète — {price}${NBSP}$`,
    unlockTitle: `Version complète — {price}${NBSP}$, paiement unique`,
    unlockList: [
      'Capsule de 7 ou 14 jours',
      'Les quatre thèmes, sans badge Countelle',
      'Un lien vers une chanson (Spotify/YouTube) et un bon pour un rendez-vous dans chaque mot',
      'Lien personnalisé (/c/vos-prenoms) et code à 4 chiffres',
      'Cartes souvenir imprimables en 300 DPI (A4, à imprimer ou à enregistrer en PDF)',
    ],
    keepsakeNote: 'Les cartes souvenir A4 se débloquent sur votre page de gestion juste après le paiement : imprimez-les ou enregistrez-les en PDF quand vous voulez.',
    termsNote: 'Sans abonnement. Paiement géré par Creem ; remboursement possible sous 14 jours, voir les {terms}.',
    termsLink: 'conditions d’utilisation',
    keepsakeAria: 'Miniature d’une carte souvenir à imprimer',
    keepsakeEditAria: `Aperçu de la carte souvenir${NBSP}: modifier le mot affiché`,
    keepsakeDate: 'Jour 3 · dim. 14 févr.',
    keepsakeTitle: 'Joyeuse Saint-Valentin',
    keepsakeMsg: 'Aucun mot ne suffira jamais à tout dire, alors voici la version courte : c’est toi.',
    keepsakeCoupon: 'Bon pour une soirée organisée par moi',
    keepsakeSign: 'Avec tout mon amour, moi',
    keepsakeCaption: 'Carte souvenir imprimable en 300 DPI',
    resultTitle: 'Votre capsule est prête',
    resultStrong: 'Enregistrez ces trois éléments dès maintenant.',
    resultRest: 'Il n’y a pas de compte : le lien de gestion et le code de récupération sont le seul moyen de modifier la capsule plus tard.',
    sendNotice: 'Envoyez ce lien vous-même à votre moitié : Countelle n’envoie ni e-mail ni SMS.',
    passNotice: 'Gardez votre code secret en lieu sûr : il est impossible de le récupérer.',
    shareLabel: 'Lien à partager',
    shareHint: '— à envoyer à votre moitié',
    copyLink: 'Copier le lien',
    nativeShare: 'Partager…',
    whatsapp: 'WhatsApp',
    sms: 'SMS',
    ics: 'Ajouter des rappels (.ics)',
    manageLabel: 'Lien de gestion',
    manageHint: '— privé, rien que pour vous',
    recoveryLabel: 'Code de récupération en 3 mots',
    recoveryHint: '— votre code secret pour modifier depuis n’importe quel appareil',
    copyAll: 'Tout copier en 1 clic',
    emailBackup: 'M’envoyer une copie par e-mail',
    resumeText: 'Un brouillon de votre dernière visite est enregistré (le paiement n’a pas été terminé). Rien n’a été débité.',
    resumeBtn: 'Reprendre mon brouillon',
    resumeDismiss: 'Repartir de zéro',
    rt: {
      weekdays: ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'],
      months: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
      dateFormat: '{weekday} {day} {month}',
      countdown: {
        many: 'Plus que {n} jours avant la Saint-Valentin{tail}',
        one: 'Plus qu’un jour avant la Saint-Valentin{tail}',
        today: 'C’est la Saint-Valentin aujourd’hui : toutes les capsules 2027 ont déjà commencé.',
        passed: 'La Saint-Valentin 2027 est passée : toutes les capsules 2027 ont déjà commencé.',
        tail: ' — à lancer avant le 1er février pour 14 jours, le 8 pour 7 jours ou le 12 pour 3 jours.',
      },
      replaceConfirm: 'Remplacer vos mots doux actuels par ce modèle ?',
      badge: `Version complète ({price}${NBSP}$)`,
      themeNames: { 'midnight-gold': 'le thème Nuit dorée', 'blush-wax': 'le thème Cire rosée', 'vintage-rose': 'le thème Rose ancienne' },
      premiumTheme: 'un thème premium',
      reasonDays: '{n} jours',
      reasonSongs: 'des liens vers des chansons',
      reasonCoupons: 'des bons pour un rendez-vous',
      reasonSlug: 'un lien personnalisé',
      reasonPin: 'un code à 4 chiffres',
      reasonSep: ', ',
      dayLabel: 'Jour {day} · {date}',
      titleOptional: 'Titre (facultatif)',
      note: 'Mot doux',
      songLabel: 'Lien vers une chanson (Spotify/YouTube)',
      songPlaceholder: 'https://open.spotify.com/…',
      couponLabel: 'Bon pour un rendez-vous',
      couponPlaceholder: 'Bon pour une soirée ciné…',
      why: `Version complète ({price}${NBSP}$), car vous avez choisi${NBSP}: {reasons}. Vous pouvez tout prévisualiser avant de payer.`,
      presetAdded: `Mots doux «${NBSP}{label}${NBSP}» ajoutés pour {n} jours. Modifiez-les à votre guise.`,
      songInvalid: `Jour {day}${NBSP}: le lien doit être un lien https Spotify ou YouTube.`,
      slugFallback: 'Choisissez un autre lien personnalisé.',
      slugLength: 'Le lien personnalisé doit compter de 3 à 40 caractères.',
      slugPattern: 'Utilisez des lettres minuscules, des chiffres et des tirets simples (ni au début ni à la fin).',
      slugReserved: 'Ce lien personnalisé est réservé.',
      pinInvalid: 'Le code doit comporter exactement 4 chiffres.',
      keepsakeFor: 'Pour {name}',
      you: 'moi',
      withLove: 'Avec tout mon amour, {name}',
      previewEmpty: 'Écrivez un mot doux ou utilisez le remplissage automatique pour voir l’aperçu.',
      previewLink: `Lien${NBSP}: countelle.com/c/{slug}`,
      pinProtected: 'Protégé par un code',
      previewPaid: 'Aperçu de la version complète ({reasons})',
      coupon: `Bon pour un rendez-vous${NBSP}: {text}`,
      songOk: '♫ Écouter notre chanson',
      songBad: '♫ Le lien doit pointer vers Spotify ou YouTube (https)',
      namesMissing: 'Ajoutez d’abord les deux prénoms à l’étape 3.',
      firstThreeMissing: 'Écrivez au moins l’un des trois premiers mots doux (ou utilisez le remplissage automatique).',
      createFailed: 'Impossible de créer la capsule. Veuillez réessayer.',
      rateLimited: 'Trop de capsules créées. Réessayez un peu plus tard.',
      copied: `Copié${NBSP}!`,
      copyPrompt: `Copiez ceci${NBSP}:`,
      yourLink: `Votre lien${NBSP}: countelle.com/c/{slug}`,
      slugDefault: 'vos-prenoms',
      pinUseFour: 'Saisissez exactement 4 chiffres.',
      creating: 'Création de votre capsule…',
      savingCheckout: 'Enregistrement du brouillon et ouverture du paiement sécurisé…',
      checkoutUnavailable: 'Le paiement est momentanément indisponible. Votre brouillon est enregistré : ouvrez votre lien de gestion plus tard pour débloquer la capsule.',
      checkoutFailed: 'Le paiement n’a pas pu démarrer. Votre brouillon est enregistré : ouvrez votre lien de gestion pour réessayer.',
      copyAllFallback: `Lien de gestion${NBSP}: {manage}\nCode de récupération en 3 mots${NBSP}: {code}`,
      nativeShareTitle: 'Une capsule de mots doux pour toi',
      nativeShareText: 'Je t’ai préparé une capsule de mots doux pour la Saint-Valentin.',
      allStarted: 'Toutes les capsules 2027 ont déjà commencé : il n’est plus possible d’en créer.',
      previewTapHint: 'Toucher pour modifier',
      previewEditAria: 'Modifier le mot du jour {day}',
      editingDay: 'Modification du mot du jour {day}.',
      keepsakeEditing: 'Modification du mot affiché sur la carte souvenir.',
      networkError: `Connexion perdue. Vos mots doux sont toujours là${NBSP}: touchez à nouveau pour réessayer.`,
      checkoutReturned: `Le paiement n’a pas été terminé, rien n’a donc été débité. Votre brouillon est toujours là${NBSP}: touchez le bouton de déblocage pour réessayer.`,
      resumeRestored: 'Votre brouillon est de retour. Relisez-le, puis touchez le bouton de déblocage pour passer au paiement.',
    },
  },
  es: {
    durations: {
      '3': { title: '3 días · Gratis', sub: 'Del vie 12 al dom 14 de febrero de 2027 (fin de semana de San Valentín)' },
      '7': { title: '7 días · Versión completa ({price} US$)', sub: 'Del lun 8 al dom 14 de febrero de 2027' },
      '14': { title: '14 días · Versión completa ({price} US$)', sub: 'Del lun 1 al dom 14 de febrero de 2027' },
    },
    pastStart: 'Ya pasó su fecha de inicio',
    step1: 'Paso 1 — Elige cuántos días',
    step2: 'Paso 2 — Elige un tema',
    step3: 'Paso 3 — Nombres y mensajes',
    step4: 'Paso 4 — Enlace personalizado y PIN (opcional)',
    themes: { 'classic-cream': 'Crema clásico', 'midnight-gold': 'Noche dorada', 'blush-wax': 'Lacre rosa', 'vintage-rose': 'Rosa antiguo' },
    themeFree: 'Gratis',
    themePaid: 'Incluido en la versión completa de {price} US$',
    sender: 'Tu nombre',
    recipient: 'El nombre de tu pareja',
    autofillLabel: 'Autocompletar con un clic',
    autofillHint:
      'Autocompletar escribe todos los mensajes por ti, adaptados a la duración que elegiste. Cambia lo que quieras antes de guardar. Cada mensaje también puede llevar un enlace a una canción y un vale para una cita ({badge}).',
    step4Hint: '{badge} Pruébalos ya: la vista previa muestra exactamente lo que verá tu pareja.',
    slugLabel: 'Enlace personalizado: countelle.com/c/…',
    slugPlaceholder: 'sus-nombres',
    slugHint: 'De 3 a 40 letras minúsculas, números o guiones; por ejemplo, /c/lucia-y-mateo.',
    pinLabel: 'PIN de 4 dígitos para tu pareja',
    pinHint: 'Tu pareja lo escribe antes de abrir los sobres.',
    previewBtn: 'Ver los sobres',
    freeBtn: 'Crear mi enlace gratis',
    unlockBtn: 'Ver y desbloquear la cápsula completa — {price} US$',
    unlockTitle: 'Versión completa — {price} US$, pago único',
    unlockList: [
      'Cápsula de 7 o 14 días',
      'Los cuatro temas, sin el sello de Countelle',
      'Un enlace a una canción (Spotify/YouTube) y un vale para una cita en cada mensaje',
      'Enlace personalizado (/c/sus-nombres) y PIN de 4 dígitos',
      'Tarjetas de recuerdo imprimibles a 300 DPI (A4, para imprimir o guardar en PDF)',
    ],
    keepsakeNote: 'Las tarjetas de recuerdo A4 se desbloquean en tu página de gestión justo después del pago: imprímelas o guárdalas en PDF cuando quieras.',
    termsNote: 'Sin suscripción. Pagos gestionados por Creem; política de reembolso de 14 días en las {terms}.',
    termsLink: 'condiciones de uso',
    keepsakeAria: 'Miniatura de una tarjeta de recuerdo imprimible',
    keepsakeEditAria: 'Vista previa de la tarjeta de recuerdo: editar el mensaje que muestra',
    keepsakeDate: 'Día 3 · dom 14 feb',
    keepsakeTitle: 'Feliz San Valentín',
    keepsakeMsg: 'Ningún mensaje podría decirlo todo, así que aquí va la versión corta: eres tú.',
    keepsakeCoupon: 'Vale por una cita organizada por mí',
    keepsakeSign: 'Con todo mi amor, yo',
    keepsakeCaption: 'Tarjeta de recuerdo imprimible a 300 DPI',
    resultTitle: 'Tu cápsula está lista',
    resultStrong: 'Guarda ahora estas tres cosas.',
    resultRest: 'No hay cuentas, así que el enlace de gestión y el código de recuperación son la única forma de editarla más adelante.',
    sendNotice: 'Este enlace se lo envías tú a tu pareja: Countelle no lo manda por correo ni por mensaje.',
    passNotice: 'Guarda tu código de edición en un lugar seguro: no se puede recuperar.',
    shareLabel: 'Enlace para compartir',
    shareHint: '— envíaselo a tu pareja',
    copyLink: 'Copiar enlace',
    nativeShare: 'Compartir…',
    whatsapp: 'WhatsApp',
    sms: 'SMS',
    ics: 'Añadir recordatorios (.ics)',
    manageLabel: 'Enlace de gestión',
    manageHint: '— privado, solo para ti',
    recoveryLabel: 'Código de recuperación de 3 palabras',
    recoveryHint: '— tu código para editar desde cualquier dispositivo',
    copyAll: 'Copiar todo con 1 clic',
    emailBackup: 'Enviarme una copia por correo',
    resumeText: 'Tienes un borrador guardado de tu última visita (el pago no se terminó). No se cobró nada.',
    resumeBtn: 'Retomar mi borrador',
    resumeDismiss: 'Empezar de cero',
    rt: {
      weekdays: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'],
      months: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'],
      dateFormat: '{weekday} {day} {month}',
      countdown: {
        many: 'Faltan {n} días para San Valentín{tail}',
        one: 'Falta 1 día para San Valentín{tail}',
        today: 'Hoy es San Valentín: todas las cápsulas de 2027 ya empezaron.',
        passed: 'San Valentín 2027 ya pasó: todas las cápsulas de 2027 ya empezaron.',
        tail: ' — empieza antes del 1 de febrero para 14 días, del 8 para 7 días o del 12 para 3 días.',
      },
      replaceConfirm: '¿Reemplazar tus mensajes actuales por esta plantilla?',
      badge: 'Versión completa ({price} US$)',
      themeNames: { 'midnight-gold': 'el tema Noche dorada', 'blush-wax': 'el tema Lacre rosa', 'vintage-rose': 'el tema Rosa antiguo' },
      premiumTheme: 'un tema premium',
      reasonDays: '{n} días',
      reasonSongs: 'enlaces a canciones',
      reasonCoupons: 'vales para citas',
      reasonSlug: 'enlace personalizado',
      reasonPin: 'PIN de 4 dígitos',
      reasonSep: ', ',
      dayLabel: 'Día {day} · {date}',
      titleOptional: 'Título (opcional)',
      note: 'Mensaje',
      songLabel: 'Enlace a una canción (Spotify/YouTube)',
      songPlaceholder: 'https://open.spotify.com/…',
      couponLabel: 'Vale para una cita',
      couponPlaceholder: 'Vale por una noche de peli…',
      why: 'Versión completa ({price} US$) porque elegiste: {reasons}. Puedes verlo todo antes de pagar.',
      presetAdded: 'Mensajes «{label}» añadidos para {n} días. Edita lo que quieras.',
      songInvalid: 'Día {day}: el enlace debe ser un enlace https de Spotify o YouTube.',
      slugFallback: 'Elige otro enlace personalizado.',
      slugLength: 'El enlace personalizado debe tener entre 3 y 40 caracteres.',
      slugPattern: 'Usa letras minúsculas, números y guiones sueltos (ni al principio ni al final).',
      slugReserved: 'Ese enlace personalizado está reservado.',
      pinInvalid: 'El PIN debe tener exactamente 4 dígitos.',
      keepsakeFor: 'Para {name}',
      you: 'yo',
      withLove: 'Con todo mi amor, {name}',
      previewEmpty: 'Escribe un mensaje o usa Autocompletar para ver la vista previa.',
      previewLink: 'Enlace: countelle.com/c/{slug}',
      pinProtected: 'Protegido con PIN',
      previewPaid: 'Vista previa de la versión completa ({reasons})',
      coupon: 'Vale para una cita: {text}',
      songOk: '♫ Escuchar nuestra canción',
      songBad: '♫ El enlace debe ser de Spotify o YouTube (https)',
      namesMissing: 'Primero añade los dos nombres en el paso 3.',
      firstThreeMissing: 'Escribe al menos uno de los tres primeros mensajes (o usa Autocompletar).',
      createFailed: 'No se pudo crear la cápsula. Inténtalo de nuevo.',
      rateLimited: 'Se han creado demasiadas cápsulas. Inténtalo más tarde.',
      copied: '¡Copiado!',
      copyPrompt: 'Copia esto:',
      yourLink: 'Tu enlace: countelle.com/c/{slug}',
      slugDefault: 'sus-nombres',
      pinUseFour: 'Escribe exactamente 4 dígitos.',
      creating: 'Creando tu cápsula…',
      savingCheckout: 'Guardando tu borrador y abriendo el pago seguro…',
      checkoutUnavailable: 'El pago no está disponible en este momento. Tu borrador está guardado: abre tu enlace de gestión más tarde para desbloquearla.',
      checkoutFailed: 'No se pudo iniciar el pago. Tu borrador está guardado: abre tu enlace de gestión para intentarlo de nuevo.',
      copyAllFallback: 'Enlace de gestión: {manage}\nCódigo de recuperación de 3 palabras: {code}',
      nativeShareTitle: 'Una cápsula de mensajes de amor para ti',
      nativeShareText: 'Te preparé una cápsula de mensajes de amor para San Valentín.',
      allStarted: 'Todas las cápsulas de 2027 ya empezaron, así que ya no se pueden crear nuevas.',
      previewTapHint: 'Toca para editar',
      previewEditAria: 'Editar el mensaje del día {day}',
      editingDay: 'Editando el mensaje del día {day}.',
      keepsakeEditing: 'Editando el mensaje que aparece en la tarjeta de recuerdo.',
      networkError: 'Se perdió la conexión. Tus mensajes siguen aquí: toca de nuevo para reintentar.',
      checkoutReturned: 'El pago no se completó, así que no se cobró nada. Tu borrador sigue aquí: toca el botón de desbloqueo para intentarlo de nuevo.',
      resumeRestored: 'Tu borrador está de vuelta. Revísalo y toca el botón de desbloqueo para ir al pago.',
    },
  },
};

/** Fills `{name}` placeholders with plain text. */
export function fillCreator(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** Splits a template around one `{token}` so the token can be rendered as markup by the caller. */
export function splitOn(template: string, token: string): [string, string] {
  const i = template.indexOf(`{${token}}`);
  return i < 0 ? [template, ''] : [template.slice(0, i), template.slice(i + token.length + 2)];
}
