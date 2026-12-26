/**
 * Homepage dual-tool buttons (/, /fr/, /es/), rendered by src/components/HomeToolsCta.astro
 * between the live countdown and the context note. Owner copy for the labels (trilingual-r1). The left card (key
 * `tree`, kept for the existing styles) points at the 2027 New Year Wish Card Maker since 2026-12-26 (owner copy).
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
      href: TRILINGUAL_ROUTES.newYearCard.en,
      emoji: '✨',
      label: 'Create a 2027 New Year Card →',
      sub: '7 custom wishes in a glowing black & gold poster',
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
      href: TRILINGUAL_ROUTES.newYearCard.fr,
      emoji: '✨',
      label: 'Créer ma carte de vœux 2027 →',
      sub: '7 vœux personnalisés sur une affiche dorée 2027',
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
      href: TRILINGUAL_ROUTES.newYearCard.es,
      emoji: '✨',
      label: 'Crear tarjeta de Año Nuevo 2027 →',
      sub: '7 deseos personalizados en un póster dorado 2027',
    },
    capsule: {
      href: TRILINGUAL_ROUTES.valentineLoveNotes.es,
      label: 'Crear Cápsula de Amor →',
      sub: 'Un mensaje de amor que se abre cada día hasta el 14 de febrero',
    },
  },
};
