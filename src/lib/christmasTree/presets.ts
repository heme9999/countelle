/**
 * Native French and Spanish tree presets (same keys and order as the English presets in model.ts).
 * Written for native readers, not translated line by line. Type-only imports keep this file free of runtime cycles.
 *
 * Static-page rule: the descriptions below are printed in <main>, which the site-wide commercial-word check
 * scans, so they never use cadeau(x) / regalo(s). Quotes in descriptions use « » so the page can skip
 * sample lines that a description already quotes.
 */
import type { LocalizedPresetDefinition } from './model';

const blank = (n: number) => Array.from({ length: n }, () => '');

export const TREE_PRESETS_FR: readonly LocalizedPresetDefinition[] = [
  {
    key: 'warm',
    label: 'Vœux Chaleureux',
    description:
      'Des vœux tout en douceur pour la famille et les amis, de « Joie » jusqu’à « Que ces fêtes soient douces et lumineuses », avec Tendresse, Santé et Retrouvailles au pied du sapin.',
    build: (year) => ({
      preset: 'warm',
      title: `Joyeux Noël ${year}`,
      subtitle: 'Paix, douceur et lumière',
      lines: [
        'Joie',
        'Paix',
        'Chocolat chaud',
        'Moments précieux',
        'Douceur et chaleur',
        'Merci pour cette belle année',
        'Des rires autour de la table',
        'Des souvenirs à garder tout l’hiver',
        'Que ces fêtes soient douces et lumineuses',
      ],
      presents: ['Tendresse', 'Santé', 'Retrouvailles'],
      order: 'length',
    }),
  },
  {
    key: 'partner',
    label: 'Pour Mon Amour',
    description:
      'Une déclaration en forme de sapin pour votre moitié, de « Toi » et « Nous » jusqu’à « Tout ce que je veux pour Noël, c’est toi », avec Dîner à deux, Escapade et Pour toujours dans les paquets.',
    build: () => ({
      preset: 'partner',
      title: 'Mon plus beau trésor, c’est toi',
      subtitle: 'Joyeux Noël, mon amour',
      lines: [
        'Toi',
        'Nous',
        'Soirées sous le plaid',
        'Chacun de nos fous rires',
        'Merci d’être mon refuge',
        'Encore mille aventures à deux',
        'Avec toi, même les lundis brillent',
        'Merci pour chaque souvenir de cette année',
        'Tout ce que je veux pour Noël, c’est toi',
      ],
      presents: ['Dîner à deux', 'Escapade', 'Pour toujours'],
      order: 'length',
    }),
  },
  {
    key: 'family',
    label: 'En Famille',
    description:
      'Un sapin cocooning pour toute la maisonnée, de « Amour » et « Famille » jusqu’à « Une belle et douce année à toute la famille », avec Famille, Traditions et Souvenirs sous les branches.',
    build: () => ({
      preset: 'family',
      title: 'Réunis pour les fêtes',
      subtitle: 'Le bonheur d’être ensemble',
      lines: [
        'Amour',
        'Famille',
        'Coin du feu',
        'Biscuits près du sapin',
        'Chaque instant compte',
        'Des souvenirs pour toujours',
        'Rien ne vaut d’être tous réunis',
        'Merci pour l’amour de cette maison',
        'Une belle et douce année à toute la famille',
      ],
      presents: ['Famille', 'Traditions', 'Souvenirs'],
      order: 'length',
    }),
  },
  {
    key: 'humor',
    label: 'Humour de Noël',
    description:
      'Les vérités de décembre, avec le sourire : de « Dodo » et « Raclette » jusqu’à « Pour Noël, je veux juste 8 heures de sommeil », avec Sieste, Restes et Zéro stress dans les paquets.',
    build: () => ({
      preset: 'humor',
      title: 'Survivre à décembre',
      subtitle: 'Carburant : chocolat chaud et siestes',
      lines: [
        'Dodo',
        'Raclette',
        'Zéro plan',
        'Plaid et grosses chaussettes',
        'Message d’absence activé',
        'Encore un peu de bûche ?',
        'Je n’ai encore rien emballé',
        'Les calories ne comptent pas à Noël',
        'Pour Noël, je veux juste 8 heures de sommeil',
      ],
      presents: ['Sieste', 'Restes', 'Zéro stress'],
      order: 'length',
    }),
  },
  {
    key: 'newyear',
    label: 'Cap sur 2027',
    description:
      'Des souhaits pleins d’élan pour l’année qui vient, de « Espoir » et « Santé » jusqu’à « Que 2027 t’offre ton plus beau chapitre », avec Chance, Sérénité et Grands projets au pied du sapin.',
    build: () => ({
      preset: 'newyear',
      title: 'Cap sur 2027',
      subtitle: 'Tout ce que je te souhaite',
      lines: [
        'Espoir',
        'Santé',
        'Nouveau départ',
        'De grands rêves',
        'Que de bonnes ondes',
        'De nouveaux horizons',
        'Le courage de suivre ton cœur',
        'Plein de gens qui t’aiment autour de toi',
        'Que 2027 t’offre ton plus beau chapitre',
      ],
      presents: ['Chance', 'Sérénité', 'Grands projets'],
      order: 'length',
    }),
  },
  {
    key: 'custom',
    label: 'Personnalisé',
    description:
      'Un sapin vierge : écrivez votre titre, votre sous-titre, neuf lignes et trois étiquettes, puis choisissez de trier les lignes de la plus courte à la plus longue ou de garder votre ordre.',
    build: (year) => ({
      preset: 'custom',
      title: 'Mon sapin de Noël',
      subtitle: `Joyeux Noël ${year}`,
      lines: blank(9),
      presents: blank(3),
      order: 'length',
    }),
  },
];

export const TREE_PRESETS_ES: readonly LocalizedPresetDefinition[] = [
  {
    key: 'warm',
    label: 'Buenos Deseos',
    description:
      'Buenos deseos para la familia y los amigos, desde «Paz» hasta «Que la magia de la Navidad ilumine tu hogar», con Abrazos, Salud y Tiempo Juntos esperando bajo el árbol.',
    build: (year) => ({
      preset: 'warm',
      title: `Feliz Navidad ${year}`,
      subtitle: 'Paz, alegría y mucho amor',
      lines: [
        'Paz',
        'Amor',
        'Chocolate caliente',
        'Noches en familia',
        'Risas en la mesa',
        'Gracias por este gran año',
        'Salud, calma y buenas noticias',
        'Que no falten los abrazos este invierno',
        'Que la magia de la Navidad ilumine tu hogar',
      ],
      presents: ['Abrazos', 'Salud', 'Tiempo Juntos'],
      order: 'length',
    }),
  },
  {
    key: 'partner',
    label: 'Para Mi Pareja',
    description:
      'Una carta de amor con forma de árbol para tu media naranja, desde «Tú» y «Nosotros» hasta «Todo lo que quiero esta Navidad eres tú», con Cita especial, Escapada y Para siempre en las cajas.',
    build: () => ({
      preset: 'partner',
      title: 'Lo mejor de mi Navidad eres tú',
      subtitle: 'Feliz Navidad, mi amor',
      lines: [
        'Tú',
        'Nosotros',
        'Noches de manta',
        'Cada risa contigo',
        'Gracias por ser mi hogar',
        'Más aventuras el año que viene',
        'Cada recuerdo de este año juntos',
        'Contigo, hasta los lunes son mágicos',
        'Todo lo que quiero esta Navidad eres tú',
      ],
      presents: ['Cita especial', 'Escapada', 'Para siempre'],
      order: 'length',
    }),
  },
  {
    key: 'family',
    label: 'En Familia',
    description:
      'Un árbol acogedor para toda la casa, desde «Amor» y «Familia» hasta «Un año lleno de luz para toda la familia», con Familia, Tradiciones y Recuerdos bajo las ramas.',
    build: () => ({
      preset: 'family',
      title: 'Juntos en Navidad',
      subtitle: 'Agradecidos por nuestra familia',
      lines: [
        'Amor',
        'Familia',
        'Junto al fuego',
        'Galletas junto al árbol',
        'Agradecidos por cada momento',
        'Recuerdos para toda la vida',
        'Nada como volver a estar juntos',
        'Gracias por el amor de esta casa',
        'Un año lleno de luz para toda la familia',
      ],
      presents: ['Familia', 'Tradiciones', 'Recuerdos'],
      order: 'length',
    }),
  },
  {
    key: 'humor',
    label: 'Humor Navideño',
    description:
      'Las grandes verdades de diciembre, con humor: desde «Pijama» y «Galletas» hasta «Para Navidad solo quiero dormir 8 horas», con Siesta, Turrón y Cero estrés en las cajas.',
    build: () => ({
      preset: 'humor',
      title: 'Sobreviviendo a diciembre',
      subtitle: 'A base de turrón y espíritu navideño',
      lines: [
        'Pijama',
        'Galletas',
        'Cero planes',
        'Calcetines gorditos',
        'Modo fuera de la oficina',
        'Todavía no he envuelto nada',
        'Las calorías de diciembre no cuentan',
        'Recalentado hasta el Día de Reyes',
        'Para Navidad solo quiero dormir 8 horas',
      ],
      presents: ['Siesta', 'Turrón', 'Cero estrés'],
      order: 'length',
    }),
  },
  {
    key: 'newyear',
    label: 'Bienvenido 2027',
    description:
      'Deseos llenos de ilusión para el año que empieza, desde «Esperanza» y «Salud» hasta «Que 2027 sea tu mejor capítulo», con Buena suerte, Calma y Grandes logros en las cajas.',
    build: () => ({
      preset: 'newyear',
      title: 'Bienvenido 2027',
      subtitle: 'Todo lo que deseo para ti',
      lines: [
        'Esperanza',
        'Salud',
        'Nuevo comienzo',
        'Grandes sueños',
        'Solo buena vibra',
        'Nuevos lugares por conocer',
        'Valor para ir por lo que importa',
        'Mucha gente que te quiere cerca',
        'Que 2027 sea tu mejor capítulo',
      ],
      presents: ['Buena suerte', 'Calma', 'Grandes logros'],
      order: 'length',
    }),
  },
  {
    key: 'custom',
    label: 'Personalizado',
    description:
      'Un árbol en blanco: escribe tu título, tu subtítulo, nueve frases y tres etiquetas, y elige si las frases se ordenan de la más corta a la más larga o se quedan en tu orden.',
    build: (year) => ({
      preset: 'custom',
      title: 'Mi árbol de Navidad',
      subtitle: `Feliz Navidad ${year}`,
      lines: blank(9),
      presents: blank(3),
      order: 'length',
    }),
  },
];
