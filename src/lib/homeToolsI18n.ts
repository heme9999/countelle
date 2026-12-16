/**
 * Homepage dual-tool buttons (/, /fr/, /es/), rendered by src/components/HomeToolsCta.astro
 * between the live countdown and the context note. Owner copy for the labels (trilingual-r1).
 */
import { TRILINGUAL_ROUTES, type Locale } from './i18n';

export interface HomeToolsUi {
  aria: string;
  tree: { href: string; label: string; sub: string };
  capsule: { href: string; label: string; sub: string };
}

export const HOME_TOOLS_UI: Record<Locale, HomeToolsUi> = {
  en: {
    aria: 'Free holiday tools',
    tree: {
      href: TRILINGUAL_ROUTES.christmasTree.en,
      label: 'Make a Text Christmas Tree →',
      sub: '9 short lines become a glowing poster to share',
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
      href: TRILINGUAL_ROUTES.christmasTree.fr,
      label: 'Créer un Sapin Texte →',
      sub: '9 petites lignes, une affiche lumineuse à partager',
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
      href: TRILINGUAL_ROUTES.christmasTree.es,
      label: 'Crear Árbol de Navidad →',
      sub: '9 frases cortas, un póster luminoso para compartir',
    },
    capsule: {
      href: TRILINGUAL_ROUTES.valentineLoveNotes.es,
      label: 'Crear Cápsula de Amor →',
      sub: 'Un mensaje de amor que se abre cada día hasta el 14 de febrero',
    },
  },
};
