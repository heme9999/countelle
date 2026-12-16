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
  download: string;
  copy: string;
  whatsapp: string;
  nativeShare: string;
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
  shareText: string;
  /** WhatsApp message; {url} is replaced by the share link. */
  whatsappText: string;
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
    download: 'Download Poster Image (PNG)',
    copy: 'Copy Shareable Link',
    whatsapp: 'Share on WhatsApp',
    nativeShare: 'Share…',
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
      shareText: 'I made you a text Christmas tree 🎄',
      whatsappText: 'I made you a text Christmas tree 🎄 {url}',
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
    download: 'Télécharger l’affiche (PNG)',
    copy: 'Copier le lien à partager',
    whatsapp: 'Partager sur WhatsApp',
    nativeShare: 'Partager…',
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
      shareText: 'Je t’ai préparé un sapin de Noël en texte 🎄',
      whatsappText: 'Je t’ai préparé un sapin de Noël en texte 🎄 {url}',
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
    download: 'Descargar póster (PNG)',
    copy: 'Copiar enlace para compartir',
    whatsapp: 'Compartir en WhatsApp',
    nativeShare: 'Compartir…',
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
      shareText: 'Te hice un árbol de Navidad de texto 🎄',
      whatsappText: 'Te hice un árbol de Navidad de texto 🎄 {url}',
      randomConfirm: '¿Reemplazar el texto de tu árbol con esta plantilla?',
      filename: 'arbol-de-navidad-texto.png',
    },
  },
};

export const fill = (template: string, vars: Record<string, string | number>): string =>
  template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
