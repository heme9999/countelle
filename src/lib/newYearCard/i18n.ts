/**
 * UI copy for the 2027 New Year Wish Card Maker (src/components/NewYearCardTool.astro), per page language.
 * FR / ES are written natively. `runtime` is serialized into the page as JSON for the client script.
 */
import type { CardLang } from './model';

export interface CardRuntimeUi {
  downloaded: string;
  downloadFailed: string;
  /** "{label} loaded." */
  presetLoaded: string;
  copied: string;
  copyFallback: string;
  tooLong: string;
  editCopy: string;
  inspired: string;
  inspireConfirm: string;
  shareTitle: string;
  /** Prefilled share / WhatsApp text; the link follows after one space. */
  shareText: string;
  filename: string;
  /** Tap on the poster: "Editing: {field}." */
  editingField: string;
}

export interface CardUi {
  notice: string;
  /** The poster preview is a button: tapping a line focuses the matching field. */
  previewAria: string;
  previewHint: string;
  presetsAria: string;
  inspire: string;
  inspireTitle: string;
  toLabel: string;
  toPlaceholder: string;
  fromLabel: string;
  fromPlaceholder: string;
  optional: string;
  titleLabel: string;
  subtitleLabel: string;
  step1: string;
  step2: string;
  step3: string;
  wishHint: string;
  /** "Wish {n}" (screen-reader label and placeholder). */
  wish: string;
  /** "Badge {n}". */
  badge: string;
  actionsAria: string;
  download: string;
  copy: string;
  share: string;
  whatsapp: string;
  emptyNote: string;
  /** <noscript> note under the action buttons. */
  noscript: string;
  howTitle: string;
  howItems: string[];
  linkLabel: string;
  sharedAria: string;
  sharedKicker: string;
  createOwn: string;
  sharedDownload: string;
  sharedEdit: string;
  runtime: CardRuntimeUi;
}

export const CARD_UI: Record<CardLang, CardUi> = {
  en: {
    notice: 'That card link looks incomplete or damaged, so a fresh card has been opened instead.',
    previewAria: 'Card preview: tap any line to edit it',
    previewHint: '✎ Tap any line on the card to edit it',
    presetsAria: 'Card presets',
    inspire: '✨ Random inspiration',
    inspireTitle: 'Fill the seven wishes with a random mix',
    toLabel: 'To',
    toPlaceholder: 'e.g. Sarah',
    fromLabel: 'From',
    fromPlaceholder: 'e.g. Alex',
    optional: '(optional)',
    titleLabel: 'Card title',
    subtitleLabel: 'Subtitle',
    step1: 'Step 1 · Pick a preset & add names',
    step2: 'Step 2 · Write your 7 wishes',
    step3: 'Step 3 · Choose 3 gold badges',
    wishHint: 'Short wishes look best. Long ones shrink to fit their card.',
    wish: 'Wish {n}',
    badge: 'Badge {n}',
    actionsAria: 'Card actions',
    download: 'Download PNG',
    copy: 'Copy Link',
    share: 'Share',
    whatsapp: 'Share on WhatsApp',
    emptyNote: 'Write at least one wish to share or download your card.',
    noscript: 'JavaScript is needed to edit, copy or download the card. Please turn it on in your browser.',
    howTitle: 'How it works & your privacy',
    howItems: [
      'Your card is drawn entirely in your browser, including the PNG.',
      'Countelle’s servers never save any of your words.',
      'The ?card= link carries the text you typed, so anyone with the link can read it. Send it only to people you choose.',
    ],
    linkLabel: 'Shareable link',
    sharedAria: 'Shared New Year wish card',
    sharedKicker: 'Someone sent you a 2027 New Year wish card',
    createOwn: 'Create Your Own 2027 New Year Card →',
    sharedDownload: 'Download PNG',
    sharedEdit: 'Edit a copy',
    runtime: {
      downloaded: 'Card downloaded (1080 × 1440 PNG).',
      downloadFailed: 'Sorry, this browser could not create the image. Try a screenshot instead.',
      presetLoaded: '{label} loaded.',
      copied: 'Link copied. Anyone who opens it sees your card full-screen.',
      copyFallback: 'Copy the selected link above to share your card.',
      tooLong: 'This card is too long to fit in a link. Shorten a few wishes and try again.',
      editCopy: 'This is your copy. Change anything, then share your own link.',
      inspired: 'Seven new wishes picked at random.',
      inspireConfirm: 'Replace your current wishes with a random mix?',
      shareTitle: 'My 2027 New Year wish card',
      shareText: 'Happy New Year 2027! ✨ I made you a wish card:',
      filename: 'new-year-wish-card-2027.png',
      editingField: 'Editing: {field}.',
    },
  },
  fr: {
    notice: 'Ce lien de carte semble incomplet ou abîmé : une nouvelle carte a été ouverte à la place.',
    previewAria: 'Aperçu de la carte : touchez une ligne pour la modifier',
    previewHint: '✎ Touchez une ligne de la carte pour la modifier',
    presetsAria: 'Modèles de carte',
    inspire: '✨ Inspiration au hasard',
    inspireTitle: 'Remplir les sept vœux avec un mélange au hasard',
    toLabel: 'Pour (destinataire)',
    toPlaceholder: 'p. ex. Sarah',
    fromLabel: 'De la part de (signature)',
    fromPlaceholder: 'p. ex. Alex',
    optional: '(facultatif)',
    titleLabel: 'Titre de la carte',
    subtitleLabel: 'Sous-titre',
    step1: 'Étape 1 · Choisissez un modèle et ajoutez les prénoms',
    step2: 'Étape 2 · Écrivez vos 7 vœux',
    step3: 'Étape 3 · Choisissez 3 badges dorés',
    wishHint: 'Les vœux courts rendent mieux. Les plus longs rétrécissent pour tenir dans leur cadre.',
    wish: 'Vœu {n}',
    badge: 'Badge doré {n}',
    actionsAria: 'Actions de la carte',
    download: 'Télécharger en PNG',
    copy: 'Copier le lien',
    share: 'Partager',
    whatsapp: 'Partager sur WhatsApp',
    emptyNote: 'Écrivez au moins un vœu pour partager ou télécharger votre carte.',
    noscript: 'JavaScript est nécessaire pour modifier, copier ou télécharger la carte. Activez-le dans votre navigateur.',
    howTitle: 'Fonctionnement et confidentialité',
    howItems: [
      'Votre carte est dessinée entièrement dans votre navigateur, image PNG comprise.',
      'Les serveurs de Countelle n’enregistrent aucun de vos mots.',
      'Le lien ?card= contient le texte saisi : toute personne qui a le lien peut le lire. Envoyez-le seulement aux personnes choisies.',
    ],
    linkLabel: 'Lien à partager',
    sharedAria: 'Carte de vœux partagée',
    sharedKicker: 'Quelqu’un vous envoie une carte de vœux 2027',
    createOwn: 'Créer ma propre carte de vœux 2027 →',
    sharedDownload: 'Télécharger en PNG',
    sharedEdit: 'Modifier une copie',
    runtime: {
      downloaded: 'Carte téléchargée (PNG de 1080 × 1440).',
      downloadFailed: 'Désolé, ce navigateur n’a pas pu créer l’image. Essayez plutôt une capture d’écran.',
      presetLoaded: 'Modèle « {label} » chargé.',
      copied: 'Lien copié ! Toute personne qui l’ouvre verra votre carte en plein écran.',
      copyFallback: 'Copiez le lien sélectionné ci-dessus pour partager votre carte.',
      tooLong: 'Cette carte est trop longue pour tenir dans un lien. Raccourcissez quelques vœux et réessayez.',
      editCopy: 'Voici votre copie. Modifiez ce que vous voulez, puis partagez votre propre lien.',
      inspired: 'Sept nouveaux vœux tirés au hasard.',
      inspireConfirm: 'Remplacer vos vœux actuels par un mélange au hasard ?',
      shareTitle: 'Ma carte de vœux 2027',
      shareText: 'Bonne année 2027 ! ✨ Je t’ai préparé une carte de vœux :',
      filename: 'carte-de-voeux-2027.png',
      editingField: 'Modification : {field}.',
    },
  },
  es: {
    notice: 'Ese enlace de tarjeta parece incompleto o dañado, así que te abrimos una tarjeta nueva.',
    previewAria: 'Vista previa de la tarjeta: toca cualquier línea para editarla',
    previewHint: '✎ Toca cualquier línea de la tarjeta para editarla',
    presetsAria: 'Plantillas de tarjeta',
    inspire: '✨ Inspiración al azar',
    inspireTitle: 'Rellenar los siete deseos con una mezcla al azar',
    toLabel: 'Para (destinatario)',
    toPlaceholder: 'p. ej. Sara',
    fromLabel: 'De parte de (firma)',
    fromPlaceholder: 'p. ej. Alex',
    optional: '(opcional)',
    titleLabel: 'Título de la tarjeta',
    subtitleLabel: 'Subtítulo',
    step1: 'Paso 1 · Elige una plantilla y añade los nombres',
    step2: 'Paso 2 · Escribe tus 7 deseos',
    step3: 'Paso 3 · Elige 3 insignias doradas',
    wishHint: 'Los deseos cortos quedan mejor. Los largos se encogen para caber en su marco.',
    wish: 'Deseo {n}',
    badge: 'Insignia {n}',
    actionsAria: 'Acciones de la tarjeta',
    download: 'Descargar PNG',
    copy: 'Copiar enlace',
    share: 'Compartir',
    whatsapp: 'Compartir en WhatsApp',
    emptyNote: 'Escribe al menos un deseo para compartir o descargar tu tarjeta.',
    noscript: 'Se necesita JavaScript para editar, copiar o descargar la tarjeta. Actívalo en tu navegador.',
    howTitle: 'Cómo funciona y tu privacidad',
    howItems: [
      'Tu tarjeta se dibuja por completo en tu navegador, incluido el PNG.',
      'Los servidores de Countelle no guardan ninguna de tus palabras.',
      'El enlace ?card= lleva el texto que escribiste, así que quien tenga el enlace puede leerlo. Envíalo solo a quien tú elijas.',
    ],
    linkLabel: 'Enlace para compartir',
    sharedAria: 'Tarjeta de Año Nuevo compartida',
    sharedKicker: 'Alguien te ha enviado una tarjeta de Año Nuevo 2027',
    createOwn: 'Crea tu propia tarjeta de Año Nuevo 2027 →',
    sharedDownload: 'Descargar PNG',
    sharedEdit: 'Editar una copia',
    runtime: {
      downloaded: 'Tarjeta descargada (PNG de 1080 × 1440).',
      downloadFailed: 'Lo sentimos, este navegador no pudo crear la imagen. Prueba con una captura de pantalla.',
      presetLoaded: 'Plantilla «{label}» cargada.',
      copied: '¡Enlace copiado! Quien lo abra verá tu tarjeta a pantalla completa.',
      copyFallback: 'Copia el enlace seleccionado arriba para compartir tu tarjeta.',
      tooLong: 'Esta tarjeta es demasiado larga para caber en un enlace. Acorta algunos deseos y vuelve a intentarlo.',
      editCopy: 'Esta es tu copia. Cambia lo que quieras y comparte tu propio enlace.',
      inspired: 'Siete deseos nuevos elegidos al azar.',
      inspireConfirm: '¿Reemplazar tus deseos actuales por una mezcla al azar?',
      shareTitle: 'Mi tarjeta de Año Nuevo 2027',
      shareText: '¡Feliz Año Nuevo 2027! ✨ Te hice una tarjeta de deseos:',
      filename: 'tarjeta-ano-nuevo-2027.png',
      editingField: 'Editando: {field}.',
    },
  },
};

export const fillCard = (template: string, vars: Record<string, string | number>): string =>
  template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));

/** Prefilled WhatsApp / native-share message: the localized greeting, one space, then the link. */
export function cardShareMessage(ui: Pick<CardRuntimeUi, 'shareText'>, url?: string): string {
  const text = ui.shareText.trim();
  return url ? `${text} ${url}` : text;
}
