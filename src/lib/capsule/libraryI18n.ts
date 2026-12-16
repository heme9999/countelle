/**
 * Copy for the 14-day love notes library list (src/components/LoveNotesLibraryList.astro).
 * EN values mirror the English /14-days-of-love-notes/ page; FR / ES are written natively.
 */
import type { CapsuleLocale } from './types';
import type { PresetKey } from './presets';

export interface LibraryUi {
  weekdays: string[];
  /** `{weekday}` and `{day}` for a February 2027 date. */
  dateFormat: string;
  dayLabel: string;
  tocAria: string;
  headings: Record<PresetKey, string>;
  loadAll: string;
  copy: string;
  copied: string;
  copyPrompt: string;
}

export const CAPSULE_LIBRARY_UI: Record<CapsuleLocale, LibraryUi> = {
  en: {
    weekdays: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    dateFormat: '{weekday}, February {day}',
    dayLabel: 'Day {n} · {date}',
    tocAria: 'Love note categories',
    headings: {
      sweet: 'Sweet Love Notes',
      funny: 'Funny Love Notes',
      'long-distance': 'Long-Distance Love Notes',
      coupons: 'Date Night Coupons Love Notes',
    },
    loadAll: 'Load all 14 {label} notes into the online capsule →',
    copy: 'Copy note',
    copied: 'Copied!',
    copyPrompt: 'Copy this note:',
  },
  fr: {
    weekdays: ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'],
    dateFormat: '{weekday} {day} février',
    dayLabel: 'Jour {n} · {date}',
    tocAria: 'Catégories de mots doux',
    headings: {
      sweet: 'Mots doux romantiques',
      funny: 'Mots doux complices et pleins d’humour',
      'long-distance': 'Mots doux pour un amour à distance',
      coupons: 'Mots doux « bons pour un rendez-vous »',
    },
    loadAll: 'Charger les 14 mots « {label} » dans la capsule en ligne →',
    copy: 'Copier ce mot',
    copied: 'Copié !',
    copyPrompt: 'Copiez ce mot doux :',
  },
  es: {
    weekdays: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
    dateFormat: '{weekday} {day} de febrero',
    dayLabel: 'Día {n} · {date}',
    tocAria: 'Categorías de mensajes de amor',
    headings: {
      sweet: 'Mensajes de amor románticos',
      funny: 'Mensajes de amor divertidos',
      'long-distance': 'Mensajes de amor a distancia',
      coupons: 'Vales para citas en pareja',
    },
    loadAll: 'Cargar los 14 mensajes «{label}» en la cápsula online →',
    copy: 'Copiar mensaje',
    copied: '¡Copiado!',
    copyPrompt: 'Copia este mensaje:',
  },
};

/** "Monday, February 1" / "Lundi 1 février" (1er) / "Lunes 1 de febrero" for day n of February 2027. */
export function libraryDateLabel(locale: CapsuleLocale, n: number): string {
  const ui = CAPSULE_LIBRARY_UI[locale];
  const weekday = ui.weekdays[new Date(Date.UTC(2027, 1, n)).getUTCDay()]!;
  const day = locale === 'fr' && n === 1 ? '1er' : String(n);
  return ui.dateFormat.replace('{weekday}', weekday).replace('{day}', day);
}
