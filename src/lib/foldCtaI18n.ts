/**
 * Countdown-page CTA strips (src/components/FoldCtaStrip.astro): tree strip on the Christmas pages,
 * love-notes capsule strip on the Valentine's Day pages. EN mirrors the copy already hard-coded on
 * /christmas/ and /valentines-day/ (those two pages keep their own markup); FR / ES are native.
 */
import { TRILINGUAL_ROUTES, type Locale } from './i18n';

export interface FoldCtaCopy {
  href: string;
  aria: string;
  label: string;
  copy: string;
  button: string;
  pill: string;
}

export const FOLD_CTA_UI: Record<Locale, { tree: FoldCtaCopy; capsule: FoldCtaCopy }> = {
  en: {
    tree: {
      href: TRILINGUAL_ROUTES.christmasTree.en,
      aria: 'Text Christmas Tree Generator',
      label: 'TEXT CHRISTMAS TREE',
      copy: 'Turn 9 short lines into a glowing Christmas tree poster to share with family, friends, or someone special.',
      button: 'Make Your Tree →',
      pill: 'Turn 9 lines into a glowing Christmas tree →',
    },
    capsule: {
      href: TRILINGUAL_ROUTES.valentineLoveNotes.en,
      aria: 'Love Notes Capsule',
      label: 'LOVE NOTES CAPSULE',
      copy: 'Turn this countdown into a daily unlockable love-note capsule for your partner—online, no print needed.',
      button: 'Create Capsule →',
      pill: 'Turn this countdown into a daily love-note capsule →',
    },
  },
  fr: {
    tree: {
      href: TRILINGUAL_ROUTES.christmasTree.fr,
      aria: 'Générateur de sapin de Noël texte',
      label: 'SAPIN DE NOËL TEXTE',
      copy: 'Transformez 9 courtes lignes en affiche de sapin lumineux à partager avec vos proches.',
      button: 'Créer mon sapin →',
      pill: 'Transformez 9 lignes en sapin de Noël lumineux →',
    },
    capsule: {
      href: TRILINGUAL_ROUTES.valentineLoveNotes.fr,
      aria: 'Capsule de mots doux',
      label: 'CAPSULE DE MOTS DOUX',
      copy: 'Transformez ce décompte en capsule de mots doux à ouvrir chaque jour — en ligne, sans impression.',
      button: 'Créer ma capsule →',
      pill: 'Une capsule de mots doux à ouvrir chaque jour →',
    },
  },
  es: {
    tree: {
      href: TRILINGUAL_ROUTES.christmasTree.es,
      aria: 'Generador de árbol de Navidad de texto',
      label: 'ÁRBOL DE NAVIDAD DE TEXTO',
      copy: 'Convierte 9 frases cortas en un póster navideño luminoso para compartir con los tuyos.',
      button: 'Crea tu árbol →',
      pill: 'Convierte 9 frases en un árbol de Navidad →',
    },
    capsule: {
      href: TRILINGUAL_ROUTES.valentineLoveNotes.es,
      aria: 'Cápsula de mensajes de amor',
      label: 'CÁPSULA DE MENSAJES DE AMOR',
      copy: 'Convierte esta cuenta regresiva en una cápsula diaria de mensajes de amor — online, sin imprimir.',
      button: 'Crear cápsula →',
      pill: 'Crea una cápsula diaria de mensajes de amor →',
    },
  },
};
