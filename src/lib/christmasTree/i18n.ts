/**
 * UI copy for the text Christmas tree tool (src/components/ChristmasTreeTool.astro), per page language.
 * FR / ES are written natively (not translated word for word). `runtime` is serialized into the page as JSON
 * for the client script; everything else is rendered at build time.
 */
import type { TreeLang } from './model';

export interface TreeUi {
  notice: string;
  presetsAria: string;
  random: string;
  randomTitle: string;
  personalizeLegend: string;
  toLabel: string;
  toPlaceholder: string;
  fromLabel: string;
  fromPlaceholder: string;
  optional: string;
  titleLegend: string;
  titleLabel: string;
  titlePlaceholder: string;
  subtitleLabel: string;
  linesLegend: string;
  /** "Line {n}" (label and placeholder). */
  line: string;
  orderAria: string;
  orderLength: string;
  orderKeep: string;
  presentsLegend: string;
  /** "Present label {n}" (screen-reader label). */
  presentLabel: string;
  /** "Label {n}" (placeholder). */
  presentPlaceholder: string;
  /** Form step labels (bold <legend>s, never headings). */
  step1: string;
  step2: string;
  step3: string;
  /** Hint under Step 2 explaining the soft counters. */
  countHint: string;
  /** title attribute of a counter: "{count} characters, about {max} recommended". */
  countTitle: string;
  download: string;
  copy: string;
  /** Share button: native share sheet, or WhatsApp where the browser has none. */
  share: string;
  /** Share button label on browsers without a native share sheet. */
  whatsapp: string;
  /** Note shown next to the disabled buttons when all nine lines are blank. */
  emptyNote: string;
  /** <noscript> note under the action buttons. */
  noscript: string;
  /** How-it-works / privacy box under the editor. */
  howTitle: string;
  howItems: string[];
  /** Mobile sticky bar. */
  stickyAria: string;
  previewUp: string;
  linkLabel: string;
  sharedAria: string;
  sharedKicker: string;
  createOwn: string;
  sharedDownload: string;
  sharedEdit: string;
  runtime: TreeRuntimeUi;
}

export interface TreeRuntimeUi {
  downloaded: string;
  downloadFailed: string;
  /** "{label} loaded." */
  presetLoaded: string;
  copied: string;
  copyFallback: string;
  tooLong: string;
  editCopy: string;
  shareTitle: string;
  /** Prefilled share / WhatsApp text (the link follows after one space); {year} is the Christmas season year. */
  shareText: string;
  randomConfirm: string;
  filename: string;
}

export const TREE_UI: Record<TreeLang, TreeUi> = {
  en: {
    notice: 'That tree link looks incomplete or damaged, so a fresh tree has been opened instead.',
    presetsAria: 'Tree presets',
    random: '🎲 Random Preset',
    randomTitle: 'Load the next preset',
    personalizeLegend: 'Personalize',
    toLabel: 'To',
    toPlaceholder: 'e.g. Mom, Sarah, or Alex',
    fromLabel: 'From',
    fromPlaceholder: 'e.g. Alex',
    optional: '(optional)',
    titleLegend: 'Title',
    titleLabel: 'Tree title',
    titlePlaceholder: 'My Christmas Tree',
    subtitleLabel: 'Subtitle',
    linesLegend: 'Nine tree lines',
    line: 'Line {n}',
    orderAria: 'Line order',
    orderLength: 'Auto-sort short → long (tree shape)',
    orderKeep: 'Keep my order, top to bottom',
    presentsLegend: 'Presents under the tree',
    presentLabel: 'Present label {n}',
    presentPlaceholder: 'Label {n}',
    step1: 'Step 1 · Choose a Preset & Personalize',
    step2: 'Step 2 · Write Your 9 Tree Lines',
    step3: 'Step 3 · Customize the 3 Presents',
    countHint: 'The small counters show characters / a comfortable length for each tier. They are only a guide: longer lines shrink to fit.',
    countTitle: '{count} characters, about {max} fit comfortably',
    download: 'Download Poster (PNG)',
    copy: 'Copy Link',
    share: 'Share',
    whatsapp: 'Share on WhatsApp',
    emptyNote: 'Add at least one line to share or download your tree.',
    noscript: 'JavaScript is needed to edit, copy or download the poster. Please turn it on in your browser.',
    howTitle: 'How it works & your privacy',
    howItems: [
      'Your tree is drawn 100% in your browser, including the poster image.',
      'Countelle’s servers never save any of your text.',
      'The ?tree= share link contains the words you typed, so anyone with the link can read them. Only send it to people you trust.',
    ],
    stickyAria: 'Quick tree actions',
    previewUp: 'Preview Tree ↑',
    linkLabel: 'Shareable link',
    sharedAria: 'Shared Christmas tree',
    sharedKicker: 'Someone made you a text Christmas tree',
    createOwn: 'Create Your Own Text Christmas Tree →',
    sharedDownload: 'Download this poster',
    sharedEdit: 'Edit a copy',
    runtime: {
      downloaded: 'Poster image downloaded (1080 × 1440 PNG).',
      downloadFailed: 'Sorry, this browser could not create the image. Try a screenshot instead.',
      presetLoaded: '{label} loaded.',
      copied: 'Link copied. Anyone who opens it sees your tree full-screen.',
      copyFallback: 'Copy the selected link above to share your tree.',
      tooLong: 'This tree is too long to fit in a link. Shorten a few lines and try again.',
      editCopy: 'This is your copy. Edit anything, then share your own link.',
      shareTitle: 'My text Christmas tree',
      shareText: 'Merry Christmas {year}! 🎄 I made you a text Christmas tree:',
      randomConfirm: 'Replace your current tree text with this preset?',
      filename: 'text-christmas-tree.png',
    },
  },
  fr: {
    notice: 'Ce lien de sapin semble incomplet ou abîmé : un nouveau sapin a été ouvert à la place.',
    presetsAria: 'Modèles de sapin',
    random: '🎲 Modèle au hasard',
    randomTitle: 'Charger le modèle suivant',
    personalizeLegend: 'Personnaliser',
    toLabel: 'Destinataire',
    toPlaceholder: 'ex. Maman, Sarah ou Alex',
    fromLabel: 'De la part de',
    fromPlaceholder: 'ex. Alex',
    optional: '(facultatif)',
    titleLegend: 'Titre',
    titleLabel: 'Titre du sapin',
    titlePlaceholder: 'Mon sapin de Noël',
    subtitleLabel: 'Sous-titre',
    linesLegend: 'Les neuf lignes du sapin',
    line: 'Ligne {n}',
    orderAria: 'Ordre des lignes',
    orderLength: 'Tri automatique, de la plus courte à la plus longue (forme de sapin)',
    orderKeep: 'Garder mon ordre, de haut en bas',
    presentsLegend: 'Les paquets au pied du sapin',
    presentLabel: 'Étiquette du paquet {n}',
    presentPlaceholder: 'Étiquette {n}',
    step1: 'Étape 1 · Choisissez un modèle et personnalisez',
    step2: 'Étape 2 · Écrivez les 9 lignes du sapin',
    step3: 'Étape 3 · Personnalisez les 3 paquets',
    countHint: 'Les petits compteurs indiquent le nombre de caractères / la longueur conseillée pour chaque étage. Ce n’est qu’un repère : une ligne plus longue rétrécit pour tenir.',
    countTitle: '{count} caractères, environ {max} conseillés',
    download: 'Télécharger l’affiche (PNG)',
    copy: 'Copier le lien',
    share: 'Partager',
    whatsapp: 'Partager sur WhatsApp',
    emptyNote: 'Ajoutez au moins une ligne pour partager ou télécharger votre sapin.',
    noscript: 'JavaScript est nécessaire pour modifier, copier ou télécharger l’affiche. Activez-le dans votre navigateur.',
    howTitle: 'Comment ça marche et confidentialité',
    howItems: [
      'Votre sapin est dessiné à 100 % dans votre navigateur, affiche comprise.',
      'Countelle n’enregistre aucun de vos textes sur ses serveurs.',
      'Le lien de partage ?tree= contient les mots que vous avez saisis : toute personne qui a le lien peut les lire. Envoyez-le seulement à des personnes de confiance.',
    ],
    stickyAria: 'Actions rapides du sapin',
    previewUp: 'Voir le sapin ↑',
    linkLabel: 'Lien à partager',
    sharedAria: 'Sapin de Noël partagé',
    sharedKicker: 'Quelqu’un vous a préparé un sapin de Noël en texte',
    createOwn: 'Créer mon sapin →',
    sharedDownload: 'Télécharger cette affiche',
    sharedEdit: 'Modifier une copie',
    runtime: {
      downloaded: 'Affiche téléchargée (PNG 1080 × 1440).',
      downloadFailed: 'Désolé, ce navigateur n’a pas pu créer l’image. Faites plutôt une capture d’écran.',
      presetLoaded: 'Modèle « {label} » chargé.',
      copied: 'Lien copié ! La personne qui l’ouvre verra votre sapin en plein écran.',
      copyFallback: 'Copiez le lien sélectionné ci-dessus pour partager votre sapin.',
      tooLong: 'Ce sapin est trop long pour tenir dans un lien. Raccourcissez quelques lignes et réessayez.',
      editCopy: 'Voici votre copie. Modifiez ce que vous voulez, puis partagez votre propre lien.',
      shareTitle: 'Mon sapin de Noël en texte',
      shareText: 'Joyeux Noël {year} ! 🎄 Je t’ai préparé un sapin de Noël en texte :',
      randomConfirm: 'Remplacer le texte de votre sapin par ce modèle ?',
      filename: 'sapin-de-noel-texte.png',
    },
  },
  es: {
    notice: 'Ese enlace del árbol parece incompleto o dañado, así que te abrimos un árbol nuevo.',
    presetsAria: 'Plantillas del árbol',
    random: '🎲 Plantilla al azar',
    randomTitle: 'Cargar la siguiente plantilla',
    personalizeLegend: 'Personaliza',
    toLabel: 'Para (Destinatario)',
    toPlaceholder: 'p. ej. Mamá, Sara o Alex',
    fromLabel: 'De parte de (Firma)',
    fromPlaceholder: 'p. ej. Alex',
    optional: '(opcional)',
    titleLegend: 'Título',
    titleLabel: 'Título del árbol',
    titlePlaceholder: 'Mi árbol de Navidad',
    subtitleLabel: 'Subtítulo',
    linesLegend: 'Las nueve frases del árbol',
    line: 'Frase {n}',
    orderAria: 'Orden de las frases',
    orderLength: 'Ordenar de la más corta a la más larga (forma de árbol)',
    orderKeep: 'Mantener mi orden, de arriba abajo',
    presentsLegend: 'Las cajas bajo el árbol',
    presentLabel: 'Etiqueta de la caja {n}',
    presentPlaceholder: 'Etiqueta {n}',
    step1: 'Paso 1 · Elige una plantilla y personaliza',
    step2: 'Paso 2 · Escribe las 9 frases del árbol',
    step3: 'Paso 3 · Personaliza las 3 cajas',
    countHint: 'Los pequeños contadores muestran caracteres / la longitud recomendada para cada nivel. Son solo una guía: las frases más largas se encogen para caber.',
    countTitle: '{count} caracteres, unos {max} recomendados',
    download: 'Descargar póster (PNG)',
    copy: 'Copiar enlace',
    share: 'Compartir',
    whatsapp: 'Compartir en WhatsApp',
    emptyNote: 'Añade al menos una frase para compartir o descargar tu árbol.',
    noscript: 'Se necesita JavaScript para editar, copiar o descargar el póster. Actívalo en tu navegador.',
    howTitle: 'Cómo funciona y tu privacidad',
    howItems: [
      'Tu árbol se dibuja al 100 % en tu navegador, incluido el póster.',
      'Countelle no guarda ninguno de tus textos en sus servidores.',
      'El enlace para compartir ?tree= contiene las palabras que escribiste, así que quien tenga el enlace puede leerlas. Envíalo solo a personas de confianza.',
    ],
    stickyAria: 'Acciones rápidas del árbol',
    previewUp: 'Ver el árbol ↑',
    linkLabel: 'Enlace para compartir',
    sharedAria: 'Árbol de Navidad compartido',
    sharedKicker: 'Alguien te ha hecho un árbol de Navidad de texto',
    createOwn: 'Crea tu árbol →',
    sharedDownload: 'Descargar este póster',
    sharedEdit: 'Editar una copia',
    runtime: {
      downloaded: 'Póster descargado (PNG de 1080 × 1440).',
      downloadFailed: 'Lo sentimos, este navegador no pudo crear la imagen. Prueba con una captura de pantalla.',
      presetLoaded: 'Plantilla «{label}» cargada.',
      copied: '¡Enlace copiado! Quien lo abra verá tu árbol a pantalla completa.',
      copyFallback: 'Copia el enlace seleccionado arriba para compartir tu árbol.',
      tooLong: 'Este árbol es demasiado largo para caber en un enlace. Acorta algunas frases y vuelve a intentarlo.',
      editCopy: 'Esta es tu copia. Cambia lo que quieras y comparte tu propio enlace.',
      shareTitle: 'Mi árbol de Navidad de texto',
      shareText: '¡Feliz Navidad {year}! 🎄 Te hice un árbol de Navidad de texto:',
      randomConfirm: '¿Reemplazar el texto de tu árbol con esta plantilla?',
      filename: 'arbol-de-navidad-texto.png',
    },
  },
};

/** Prefilled WhatsApp / native-share message: the localized greeting, one space, then the link. */
export function shareMessage(ui: Pick<TreeRuntimeUi, 'shareText'>, year: number, url?: string): string {
  const text = fill(ui.shareText, { year: String(year) }).trim();
  return url ? `${text} ${url}` : text;
}

export const fill = (template: string, vars: Record<string, string | number>): string =>
  template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
