/**
 * Homepage dual-tool buttons (/, /fr/, /es/), rendered by src/components/HomeToolsCta.astro
 * between the live countdown and the context note. Owner copy for the labels (trilingual-r1); tree card
 * reworded to the 2027 New Year wish tree (owner, 2026-12-26), href unchanged.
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
      href: TRILINGUAL_ROUTES.christmasTree.en,
      emoji: '✨',
      label: 'Make a 2027 New Year Tree Card →',
      sub: '9 short lines become a 2027 New Year wish poster',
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
      emoji: '✨',
      label: 'Créer ma carte sapin du Nouvel An 2027 →',
      sub: '9 petites lignes, une affiche de vœux pour 2027',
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
      emoji: '✨',
      label: 'Crear tarjeta árbol de Año Nuevo 2027 →',
      sub: '9 frases cortas, un póster de deseos para 2027',
    },
    capsule: {
      href: TRILINGUAL_ROUTES.valentineLoveNotes.es,
      label: 'Crear Cápsula de Amor →',
      sub: 'Un mensaje de amor que se abre cada día hasta el 14 de febrero',
    },
  },
};
