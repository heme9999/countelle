/**
 * Homepage dual-tool buttons (/, /fr/, /es/), rendered by src/components/HomeToolsCta.astro
 * between the live countdown and the context note. Owner copy for the labels (trilingual-r1). The left card (key
 * `tree`, kept for the existing styles) pointed at the 2027 New Year Wish Card Maker from 2026-12-26 and points at the
 * Valentine's Couples Quiz from the 2027-01-05 release (owner decision), in the same short style.
 */
import { TRILINGUAL_ROUTES, type Locale } from './i18n';

export interface HomeToolsUi {
  aria: string;
  tree: { href: string; label: string; sub: string; emoji: string };
  capsule: { href: string; label: string; sub: string };
}

export const HOME_TOOLS_UI: Record<Locale, HomeToolsUi> = {
  en: {
    aria: 'Free holiday tools',
    tree: {
      href: TRILINGUAL_ROUTES.couplesQuiz.en,
      emoji: '💞',
      label: 'Take the Couples Quiz →',
      sub: '10 quick questions to find your love notes style',
    },
    capsule: {
      href: TRILINGUAL_ROUTES.valentineLoveNotes.en,
      label: 'Create Love Notes Capsule →',
      sub: 'One love note unlocks each day until Feb 14',
    },
  },
  fr: {
    aria: 'Outils de fêtes gratuits',
    tree: {
      href: TRILINGUAL_ROUTES.couplesQuiz.fr,
      emoji: '💞',
      label: 'Faire le quiz de couple →',
      sub: '10 questions pour trouver votre style de mots doux',
    },
    capsule: {
      href: TRILINGUAL_ROUTES.valentineLoveNotes.fr,
      label: 'Créer une Capsule Saint-Valentin →',
      sub: 'Un mot doux à ouvrir chaque jour jusqu’au 14 février',
    },
  },
  es: {
    aria: 'Herramientas gratis para las fiestas',
    tree: {
      href: TRILINGUAL_ROUTES.couplesQuiz.es,
      emoji: '💞',
      label: 'Hacer el test de pareja →',
      sub: '10 preguntas para descubrir tu estilo de mensajes de amor',
    },
    capsule: {
      href: TRILINGUAL_ROUTES.valentineLoveNotes.es,
      label: 'Crear Cápsula de Amor →',
      sub: 'Un mensaje de amor que se abre cada día hasta el 14 de febrero',
    },
  },
};
