/**
 * Valentine's Couples Quiz (/couples-quiz/, /fr/quiz-couple-saint-valentin/, /es/test-pareja-san-valentin/).
 * Pure data + deterministic scoring: no DOM, no network, no storage. Every answer awards +1 to exactly one of the four
 * Love Notes Capsule styles (PresetKey), so the breakdown always sums to 10. FR / ES are written natively (FR "vous",
 * ES "tú"), not translated line by line.
 */
import type { PresetKey } from '../capsule/presets';

export type QuizLang = 'en' | 'fr' | 'es';
export const QUIZ_STYLES: readonly PresetKey[] = ['sweet', 'funny', 'long-distance', 'coupons'];
/** Fixed tie-break order after the Q10 rule (see scoreQuiz). */
export const QUIZ_TIE_ORDER: readonly PresetKey[] = ['sweet', 'coupons', 'funny', 'long-distance'];
export const QUIZ_QUESTION_COUNT = 10;

export interface QuizChoice {
  key: PresetKey;
  text: string;
}
export interface QuizQuestion {
  q: string;
  choices: QuizChoice[];
}

export interface QuizStyleCopy {
  /** Archetype name, e.g. "The Heartfelt Storyteller". */
  name: string;
  /** Short label for the breakdown bars. */
  short: string;
  /** Style name inside the capsule buttons ("Start a free 3-day {cta} capsule"). */
  cta: string;
  summary: string;
  /** One concrete writing prompt shown on the result screen. */
  tip: string;
}

export interface QuizUi {
  aria: string;
  progress: string;
  back: string;
  noscript: string;
  noscriptLinks: string;
  resultKicker: string;
  runnerUp: string;
  breakdownTitle: string;
  samplesTitle: string;
  tipTitle: string;
  primaryCta: string;
  browseCta: string;
  previewCta: string;
  copySummary: string;
  copied: string;
  copyPrompt: string;
  retake: string;
  freeNote: string;
  answered: string;
  resultReady: string;
  /** Plain-text summary for the clipboard: {name} {percent} {runner} {url}. */
  summaryText: string;
  summaryRunner: string;
  styles: Record<PresetKey, QuizStyleCopy>;
}

export const QUIZ_QUESTIONS: Record<QuizLang, QuizQuestion[]> = {
  en: [
    {
      q: 'Your partner had a rough Tuesday. What is your first move?',
      choices: [
        { key: 'sweet', text: 'Write a thoughtful message naming three things you admire about them' },
        { key: 'funny', text: 'Send a ridiculous meme and offer to battle all of their enemies' },
        { key: 'long-distance', text: 'Record a long voice note or set up a video call so they hear your voice tonight' },
        { key: 'coupons', text: 'Take over dinner and put their favorite movie on the screen' },
      ],
    },
    {
      q: 'What kind of note would your partner actually keep in a drawer or save as a screenshot?',
      choices: [
        { key: 'funny', text: 'A mock-serious “official report” on their snack habits or blanket theft' },
        { key: 'coupons', text: 'A handmade voucher for breakfast in bed or a weekend outing' },
        { key: 'sweet', text: 'A specific memory of the day you realized you loved them' },
        { key: 'long-distance', text: 'A reminder that you are counting the days until you are in the same room again' },
      ],
    },
    {
      q: 'Sunday, February 14, 2027 is on the calendar. Which evening sounds best?',
      choices: [
        { key: 'long-distance', text: 'A movie or a meal in sync over a call, or finally meeting at the airport' },
        { key: 'sweet', text: 'A quiet dinner where you talk for hours with no rush' },
        { key: 'coupons', text: 'A surprise plan you organized from start to finish' },
        { key: 'funny', text: 'Cooking something far too ambitious together and laughing when it goes sideways' },
      ],
    },
    {
      q: 'Which small habit makes you feel most appreciated?',
      choices: [
        { key: 'coupons', text: 'Someone planning an evening out, or handling a chore, without being asked' },
        { key: 'long-distance', text: 'A “made it home safe” text or a good-morning voice message' },
        { key: 'funny', text: 'Trading inside jokes that nobody else in the room understands' },
        { key: 'sweet', text: 'Hearing “I am proud of you” when you least expect it' },
      ],
    },
    {
      q: 'If your relationship were a playlist, what would the vibe be?',
      choices: [
        { key: 'sweet', text: 'Acoustic late-night songs with lyrics you actually listen to' },
        { key: 'long-distance', text: 'Songs you send each other with “this reminded me of you today”' },
        { key: 'funny', text: 'Upbeat throwbacks you both belt out off-key in the kitchen' },
        { key: 'coupons', text: 'Road-trip tracks built for Saturday adventures' },
      ],
    },
    {
      q: 'How do you usually spend the days before an anniversary or Valentine’s Day?',
      choices: [
        { key: 'funny', text: 'Dropping dramatic hints and playful fake spoilers' },
        { key: 'sweet', text: 'Thinking about how much you have grown together since last year' },
        { key: 'coupons', text: 'Picking out activities, restaurants, or a cozy night in to try' },
        { key: 'long-distance', text: 'Checking the countdown and comparing calendars across busy schedules or time zones' },
      ],
    },
    {
      q: 'Looking back at old photos together, which ones make you smile first?',
      choices: [
        { key: 'long-distance', text: 'Screenshots of late-night video calls, or train and plane tickets' },
        { key: 'coupons', text: 'Weekend trips, picnics, and evenings when you tried something new' },
        { key: 'sweet', text: 'Candid quiet moments: sleepy mornings, coffee cups, holding hands' },
        { key: 'funny', text: 'Terrible blurry selfies where neither of you could stop laughing' },
      ],
    },
    {
      q: 'Pick the opening line that sounds most like you.',
      choices: [
        { key: 'sweet', text: '“You make ordinary days feel like something worth remembering.”' },
        { key: 'funny', text: '“Warning: mandatory compliments incoming. Please hydrate.”' },
        { key: 'coupons', text: '“This note is good for one evening planned entirely by me.”' },
        { key: 'long-distance', text: '“Different clock, same sky. Thinking about you right now.”' },
      ],
    },
    {
      q: 'What is the biggest obstacle to pulling off a Valentine’s surprise this year?',
      choices: [
        { key: 'coupons', text: 'Carving out uninterrupted, phone-free time together' },
        { key: 'sweet', text: 'Finding the right words without sounding stiff or cheesy' },
        { key: 'long-distance', text: 'Working around distance, travel, or opposite work shifts' },
        { key: 'funny', text: 'Keeping a straight face long enough not to give it away' },
      ],
    },
    {
      q: 'What do you most want your partner to feel on Valentine’s Day 2027?',
      choices: [
        { key: 'funny', text: 'Laughing out loud, and reminded why you are best friends' },
        { key: 'long-distance', text: 'Close to you, no matter how many miles or busy hours sit between you' },
        { key: 'sweet', text: 'Deeply seen, safe, and cherished for who they really are' },
        { key: 'coupons', text: 'Excited about the memories and plans you are about to share' },
      ],
    },
  ],
  fr: [
    {
      q: 'Votre moitié a passé un mardi difficile. Quel est votre premier réflexe ?',
      choices: [
        { key: 'sweet', text: 'Lui écrire un message qui cite trois choses que vous admirez chez votre moitié' },
        { key: 'funny', text: 'Envoyer un mème absurde et proposer d’aller régler leur compte à tous ses ennemis' },
        { key: 'long-distance', text: 'Prévoir un long message vocal ou un appel vidéo, pour que votre voix l’accompagne ce soir' },
        { key: 'coupons', text: 'Prendre le dîner en main et lancer son film préféré' },
      ],
    },
    {
      q: 'Quel mot votre moitié garderait-elle vraiment dans un tiroir ou en capture d’écran ?',
      choices: [
        { key: 'funny', text: 'Un « rapport officiel » très sérieux sur ses grignotages ou ses vols de couette' },
        { key: 'coupons', text: 'Un bon fait main pour un petit-déjeuner au lit ou une escapade le week-end' },
        { key: 'sweet', text: 'Le souvenir précis du jour où vous avez compris que c’était sérieux' },
        { key: 'long-distance', text: 'Un rappel que vous comptez les jours avant de vous retrouver dans la même pièce' },
      ],
    },
    {
      q: 'Le dimanche 14 février 2027 est noté dans l’agenda. Quelle soirée vous fait le plus envie ?',
      choices: [
        { key: 'long-distance', text: 'Un film ou un repas synchronisés en visio… ou enfin des retrouvailles sur le quai de la gare' },
        { key: 'sweet', text: 'Un dîner tranquille où l’on parle pendant des heures sans regarder la montre' },
        { key: 'coupons', text: 'Une soirée surprise que vous avez organisée de A à Z' },
        { key: 'funny', text: 'Cuisiner ensemble un plat bien trop ambitieux et rire quand tout part de travers' },
      ],
    },
    {
      q: 'Quelle petite attention vous touche le plus ?',
      choices: [
        { key: 'coupons', text: 'Qu’on organise une sortie, ou qu’on s’occupe d’une corvée, sans que vous ayez rien demandé' },
        { key: 'long-distance', text: 'Un petit message « bonne nuit » le soir ou un vocal au réveil' },
        { key: 'funny', text: 'Des blagues entre vous que personne d’autre dans la pièce ne comprend' },
        { key: 'sweet', text: 'Un compliment sincère au moment où l’on s’y attend le moins' },
      ],
    },
    {
      q: 'Si votre couple était une liste de lecture, quelle en serait l’ambiance ?',
      choices: [
        { key: 'sweet', text: 'Des ballades acoustiques du soir dont on écoute vraiment les paroles' },
        { key: 'long-distance', text: 'Des chansons qu’on s’envoie avec un « ça m’a fait penser à toi »' },
        { key: 'funny', text: 'Des tubes d’époque chantés faux, à tue-tête, dans la cuisine' },
        { key: 'coupons', text: 'La bande-son idéale pour les virées du samedi' },
      ],
    },
    {
      q: 'Comment vivez-vous les jours qui précèdent un anniversaire ou la Saint-Valentin ?',
      choices: [
        { key: 'funny', text: 'Vous semez des indices exagérés et de fausses pistes pour brouiller les cartes' },
        { key: 'sweet', text: 'Vous repensez à tout le chemin parcouru ensemble depuis l’an dernier' },
        { key: 'coupons', text: 'Vous repérez des activités, des restaurants ou une soirée cocooning à tester' },
        { key: 'long-distance', text: 'Vous surveillez le compte à rebours et comparez vos agendas, parfois d’un fuseau horaire à l’autre' },
      ],
    },
    {
      q: 'Devant vos vieilles photos, lesquelles vous font sourire en premier ?',
      choices: [
        { key: 'long-distance', text: 'Les captures d’appels vidéo tardifs et les billets de train ou d’avion' },
        { key: 'coupons', text: 'Les week-ends, les pique-niques et les soirées où vous avez tenté quelque chose de nouveau' },
        { key: 'sweet', text: 'Les moments calmes pris sur le vif : matins ensommeillés, tasses de café, mains enlacées' },
        { key: 'funny', text: 'Les selfies flous et ratés où aucun de vous deux n’arrivait à garder son sérieux' },
      ],
    },
    {
      q: 'Quelle première phrase vous ressemble le plus ?',
      choices: [
        { key: 'sweet', text: '« Avec toi, les jours ordinaires deviennent des souvenirs. »' },
        { key: 'funny', text: '« Attention : compliments obligatoires en approche. Pensez à boire de l’eau. »' },
        { key: 'coupons', text: '« Ce mot vaut une soirée entièrement organisée par moi. »' },
        { key: 'long-distance', text: '« Pas la même heure, mais le même ciel : je pense à toi. »' },
      ],
    },
    {
      q: 'Quel est le plus gros obstacle à une surprise réussie cette année ?',
      choices: [
        { key: 'coupons', text: 'Dégager du temps à deux, sans téléphone et sans interruption' },
        { key: 'sweet', text: 'Trouver les bons mots sans tomber dans le guindé ni dans le mielleux' },
        { key: 'long-distance', text: 'Composer avec la distance, les déplacements ou des horaires décalés' },
        { key: 'funny', text: 'Garder son sérieux assez longtemps pour ne rien dévoiler' },
      ],
    },
    {
      q: 'Que voulez-vous avant tout que votre moitié ressente à la Saint-Valentin 2027 ?',
      choices: [
        { key: 'funny', text: 'Un bon fou rire, et le rappel que vous êtes d’abord les meilleurs amis du monde' },
        { key: 'long-distance', text: 'Votre présence, peu importe les kilomètres ou les journées chargées qui vous séparent' },
        { key: 'sweet', text: 'De la tendresse, et la certitude d’être aimée telle qu’elle est, jusque dans les détails' },
        { key: 'coupons', text: 'L’impatience des souvenirs et des projets que vous allez partager' },
      ],
    },
  ],
  es: [
    {
      q: 'Tu pareja tuvo un martes difícil. ¿Qué es lo primero que haces?',
      choices: [
        { key: 'sweet', text: 'Le escribes un mensaje con tres cosas que admiras de su forma de ser' },
        { key: 'funny', text: 'Le mandas un meme absurdo y te ofreces a pelear contra todos sus enemigos' },
        { key: 'long-distance', text: 'Le grabas un audio largo o propones una videollamada para que escuche tu voz esta noche' },
        { key: 'coupons', text: 'Te encargas de la cena y pones su película favorita' },
      ],
    },
    {
      q: '¿Qué tipo de nota guardaría de verdad tu pareja en un cajón o en una captura de pantalla?',
      choices: [
        { key: 'funny', text: 'Un «informe oficial» muy serio sobre su manía de picar entre horas o de robarte la manta' },
        { key: 'coupons', text: 'Un vale hecho a mano para un desayuno en la cama o una escapada de fin de semana' },
        { key: 'sweet', text: 'El recuerdo exacto del día en que te diste cuenta de que te habías enamorado' },
        { key: 'long-distance', text: 'Un recordatorio de que cuentas los días que faltan para volver a estar en la misma habitación' },
      ],
    },
    {
      q: 'El domingo 14 de febrero de 2027 ya está en el calendario. ¿Qué plan te apetece más?',
      choices: [
        { key: 'long-distance', text: 'Ver la misma película o cenar a la vez por videollamada… o por fin reencontrarse en el aeropuerto' },
        { key: 'sweet', text: 'Una cena tranquila, sin prisa, hablando durante horas' },
        { key: 'coupons', text: 'Una salida sorpresa que planeaste de principio a fin' },
        { key: 'funny', text: 'Cocinar juntos algo demasiado ambicioso y reírse si termina en desastre' },
      ],
    },
    {
      q: '¿Qué pequeño gesto te llega más?',
      choices: [
        { key: 'coupons', text: 'Que alguien organice una salida, o se ocupe de una tarea de la casa, sin que tengas que pedirlo' },
        { key: 'long-distance', text: 'Un mensaje de «ya llegué» por la noche o un audio de buenos días' },
        { key: 'funny', text: 'Las bromas internas que nadie más en la sala entiende' },
        { key: 'sweet', text: 'Un elogio sincero justo cuando menos te lo esperas' },
      ],
    },
    {
      q: 'Si su relación fuera una lista de reproducción, ¿qué ambiente tendría?',
      choices: [
        { key: 'sweet', text: 'Canciones acústicas de madrugada con letras que de verdad escuchan' },
        { key: 'long-distance', text: 'Canciones que se mandan con un «esto me hizo pensar en ti»' },
        { key: 'funny', text: 'Éxitos de siempre que cantan a gritos, y desafinando, en la cocina' },
        { key: 'coupons', text: 'La banda sonora perfecta para las escapadas del sábado' },
      ],
    },
    {
      q: '¿Cómo viven los días previos a un aniversario o a San Valentín?',
      choices: [
        { key: 'funny', text: 'Soltando pistas exageradas y pistas falsas para despistar' },
        { key: 'sweet', text: 'Recordando todo lo que han crecido juntos desde el año pasado' },
        { key: 'coupons', text: 'Buscando actividades, restaurantes o una noche tranquila en casa para probar' },
        { key: 'long-distance', text: 'Mirando la cuenta regresiva y cuadrando agendas, a veces entre husos horarios distintos' },
      ],
    },
    {
      q: 'Al mirar fotos antiguas juntos, ¿cuáles te sacan una sonrisa primero?',
      choices: [
        { key: 'long-distance', text: 'Las capturas de videollamadas a deshoras y las tarjetas de embarque' },
        { key: 'coupons', text: 'Las escapadas, los pícnics y las noches en que probaron algo nuevo' },
        { key: 'sweet', text: 'Los momentos tranquilos y espontáneos: mañanas con sueño, tazas de café, manos entrelazadas' },
        { key: 'funny', text: 'Los selfis borrosos y desastrosos en los que ninguno podía parar de reír' },
      ],
    },
    {
      q: '¿Qué frase para empezar se parece más a ti?',
      choices: [
        { key: 'sweet', text: '«Contigo, los días normales se convierten en recuerdos.»' },
        { key: 'funny', text: '«Aviso: se acercan piropos obligatorios. Bebe agua.»' },
        { key: 'coupons', text: '«Esta nota vale por una noche planeada enteramente por mí.»' },
        { key: 'long-distance', text: '«Distinta hora, el mismo cielo: estoy pensando en ti.»' },
      ],
    },
    {
      q: '¿Cuál es el mayor obstáculo para dar una sorpresa este San Valentín?',
      choices: [
        { key: 'coupons', text: 'Encontrar tiempo juntos, sin pantallas y sin interrupciones' },
        { key: 'sweet', text: 'Encontrar las palabras justas sin que suene forzado ni cursi' },
        { key: 'long-distance', text: 'Cuadrar la distancia, los viajes o los turnos opuestos' },
        { key: 'funny', text: 'Aguantarte la risa el tiempo suficiente para no delatarte' },
      ],
    },
    {
      q: '¿Qué quieres que sienta tu pareja, sobre todo, el día de San Valentín 2027?',
      choices: [
        { key: 'funny', text: 'Ganas de reír a carcajadas, y recordar que ante todo son mejores amigos' },
        { key: 'long-distance', text: 'Tu cercanía, sin importar los kilómetros ni las horas ocupadas que los separen' },
        { key: 'sweet', text: 'Ternura, y la certeza de que tu cariño es sincero y profundo' },
        { key: 'coupons', text: 'Ilusión por los recuerdos y los planes que están a punto de compartir' },
      ],
    },
  ],
};

export const QUIZ_UI: Record<QuizLang, QuizUi> = {
  en: {
    aria: "Valentine's couples quiz",
    progress: 'Question {n} of {total}',
    back: '← Previous question',
    noscript: 'The quiz needs JavaScript to score your answers. You can still read every love notes style below:',
    noscriptLinks: 'all four sets of note templates',
    resultKicker: 'Your love notes style',
    runnerUp: 'With a strong streak of {name}.',
    breakdownTitle: 'Your mix across the four styles',
    samplesTitle: 'Two notes in your style to start with',
    tipTitle: 'A writing prompt for this week',
    primaryCta: 'Start a free 3-day {style} capsule →',
    browseCta: 'Browse all 14 {style} notes',
    previewCta: 'Preview the 14-day {style} set',
    copySummary: 'Copy my result',
    copied: 'Copied!',
    copyPrompt: 'Copy this:',
    retake: 'Retake the quiz',
    freeNote: 'The 3-day capsule (Fri, Feb 12 – Sun, Feb 14, 2027) is free, needs no sign-up, and opens with three notes in your style already written.',
    answered: 'Question {n} answered.',
    resultReady: 'Your result is ready: {name}.',
    summaryText: "My Valentine's love notes style is {name} ({percent}%){runner}. Take the couples quiz: {url}",
    summaryRunner: ', with a streak of {name}',
    styles: {
      sweet: {
        name: 'The Heartfelt Storyteller',
        short: 'Heartfelt',
        cta: 'Sweet',
        summary:
          'You remember the quiet details: how they take their coffee, the song playing on a rainy drive, the small kindnesses nobody else saw. Sincere, grounded words land deepest in your relationship.',
        tip: 'Write down one ordinary moment from this month that you want to remember in ten years, and tell them why.',
      },
      funny: {
        name: 'The Playful Tease',
        short: 'Playful',
        cta: 'Funny',
        summary:
          'Inside jokes, memes at midnight, and gentle roasts are your real love language. You keep affection warm by never taking yourselves too seriously.',
        tip: 'Turn one of their harmless habits into an “official announcement”, then end it with one completely sincere line.',
      },
      'long-distance': {
        name: 'The Across-the-Miles Anchor',
        short: 'Long-distance',
        cta: 'Long-Distance',
        summary:
          'Whether you live in different time zones or juggle opposite schedules, intentional check-ins and counting down to the next moment together keep you close.',
        tip: 'Describe exactly what you will do in the first ten minutes after you see each other again.',
      },
      coupons: {
        name: 'The Date-Night Planner',
        short: 'Date-night',
        cta: 'Date-Night',
        summary:
          'You show love by turning ordinary evenings into shared moments: breakfast in bed, a surprise walk, a home cook-off, or a phone-free movie night.',
        tip: 'Promise one specific evening, with a day, a place and one small detail they will love, and put it in writing.',
      },
    },
  },
  fr: {
    aria: 'Quiz de couple de la Saint-Valentin',
    progress: 'Question {n} sur {total}',
    back: '← Question précédente',
    noscript: 'Le quiz a besoin de JavaScript pour calculer votre résultat. Vous pouvez tout de même découvrir chaque style de mots doux :',
    noscriptLinks: 'les quatre séries de modèles',
    resultKicker: 'Votre style de mots doux',
    runnerUp: 'Avec une belle touche « {name} ».',
    breakdownTitle: 'Votre mélange entre les quatre styles',
    samplesTitle: 'Deux mots doux dans votre style pour commencer',
    tipTitle: 'Une idée d’écriture pour cette semaine',
    primaryCta: 'Lancer une capsule gratuite de 3 jours « {style} » →',
    browseCta: 'Voir les 14 mots doux « {style} »',
    previewCta: 'Aperçu de la série de 14 jours « {style} »',
    copySummary: 'Copier mon résultat',
    copied: 'Copié !',
    copyPrompt: 'Copiez ceci :',
    retake: 'Refaire le quiz',
    freeNote: 'La capsule de 3 jours (du ven. 12 au dim. 14 février 2027) est gratuite, sans inscription, et s’ouvre avec trois mots doux déjà rédigés dans votre style.',
    answered: 'Réponse à la question {n} enregistrée.',
    resultReady: 'Votre résultat est prêt : {name}.',
    summaryText: 'Mon style de mots doux pour la Saint-Valentin : {name} ({percent} %){runner}. Faites le quiz de couple : {url}',
    summaryRunner: ', avec une touche « {name} »',
    styles: {
      sweet: {
        name: 'Plume tendre',
        short: 'Tendresse',
        cta: 'Romantique',
        summary:
          'Vous retenez les petits détails : sa façon de prendre son café, la chanson qui passait sous la pluie, les attentions que personne d’autre n’a remarquées. Chez vous, ce sont les mots sincères et simples qui touchent le plus.',
        tip: 'Notez un moment banal de ce mois-ci dont vous voulez vous souvenir dans dix ans, et expliquez pourquoi.',
      },
      funny: {
        name: 'Esprit taquin',
        short: 'Humour',
        cta: 'Complicité & Humour',
        summary:
          'Les blagues entre vous, les mèmes envoyés à minuit et les petites moqueries affectueuses sont votre vrai langage amoureux. Vous gardez la flamme en ne vous prenant jamais trop au sérieux.',
        tip: 'Transformez l’une de ses petites manies en « communiqué officiel », puis terminez par une phrase parfaitement sincère.',
      },
      'long-distance': {
        name: 'Phare à distance',
        short: 'Distance',
        cta: 'À Distance',
        summary:
          'Fuseaux horaires différents ou horaires en décalé : ce qui vous rapproche, ce sont les nouvelles données au bon moment et le compte à rebours jusqu’aux prochaines retrouvailles.',
        tip: 'Décrivez précisément ce que vous ferez pendant les dix premières minutes de vos retrouvailles.',
      },
      coupons: {
        name: 'Architecte des rendez-vous',
        short: 'Rendez-vous',
        cta: 'Bons pour un Rendez-vous',
        summary:
          'Vous montrez votre amour en transformant une soirée ordinaire en moment partagé : petit-déjeuner au lit, balade surprise, concours de cuisine à la maison ou film sans téléphone.',
        tip: 'Promettez une soirée précise, avec un jour, un lieu et un petit détail qui lui fera plaisir, et mettez-la par écrit.',
      },
    },
  },
  es: {
    aria: 'Test de pareja de San Valentín',
    progress: 'Pregunta {n} de {total}',
    back: '← Pregunta anterior',
    noscript: 'El test necesita JavaScript para calcular tu resultado. Aun así puedes ver cada estilo de mensajes de amor:',
    noscriptLinks: 'las cuatro series de plantillas',
    resultKicker: 'Tu estilo de mensajes de amor',
    runnerUp: 'Con un buen toque de «{name}».',
    breakdownTitle: 'Tu mezcla entre los cuatro estilos',
    samplesTitle: 'Dos mensajes en tu estilo para empezar',
    tipTitle: 'Una idea para escribir esta semana',
    primaryCta: 'Empezar una cápsula gratis de 3 días «{style}» →',
    browseCta: 'Ver los 14 mensajes «{style}»',
    previewCta: 'Vista previa de la serie de 14 días «{style}»',
    copySummary: 'Copiar mi resultado',
    copied: '¡Copiado!',
    copyPrompt: 'Copia esto:',
    retake: 'Repetir el test',
    freeNote: 'La cápsula de 3 días (del vie 12 al dom 14 de febrero de 2027) es gratis, no pide registro y se abre con tres mensajes ya escritos en tu estilo.',
    answered: 'Respuesta a la pregunta {n} guardada.',
    resultReady: 'Tu resultado está listo: {name}.',
    summaryText: 'Mi estilo de mensajes de amor para San Valentín: {name} ({percent} %){runner}. Haz el test de pareja: {url}',
    summaryRunner: ', con un toque de «{name}»',
    styles: {
      sweet: {
        name: 'Alma romántica',
        short: 'Ternura',
        cta: 'Romántico',
        summary:
          'Te fijas en los detalles tranquilos: cómo toma el café, la canción que sonaba aquel día de lluvia, los pequeños gestos que nadie más vio. En tu relación, las palabras sinceras y sencillas son las que más llegan.',
        tip: 'Apunta un momento cotidiano de este mes que quieras recordar dentro de diez años y cuéntale por qué.',
      },
      funny: {
        name: 'Risa cómplice',
        short: 'Humor',
        cta: 'Divertido',
        summary:
          'Las bromas internas, los memes a medianoche y las burlas cariñosas son su verdadero idioma del amor. Mantienen viva la chispa porque nunca se toman demasiado en serio.',
        tip: 'Convierte una de sus manías inofensivas en un «comunicado oficial» y termina con una frase totalmente sincera.',
      },
      'long-distance': {
        name: 'Faro a distancia',
        short: 'Distancia',
        cta: 'A Distancia',
        summary:
          'Vivan en husos horarios distintos o con turnos opuestos, lo que los mantiene cerca son los mensajes a tiempo y la cuenta regresiva hasta el próximo reencuentro.',
        tip: 'Describe con detalle qué harán en los primeros diez minutos cuando vuelvan a verse.',
      },
      coupons: {
        name: 'Planes de a dos',
        short: 'Citas',
        cta: 'Vales para Citas',
        summary:
          'Demuestras tu amor convirtiendo una noche cualquiera en un momento compartido: desayuno en la cama, un paseo sorpresa, un duelo de cocina en casa o una peli sin pantallas de por medio.',
        tip: 'Promete una noche concreta, con día, lugar y un pequeño detalle que le encante, y déjala por escrito.',
      },
    },
  },
};

export interface QuizResult {
  scores: Record<PresetKey, number>;
  /** Whole percentages that always sum to 100 (largest-remainder rounding, ties in QUIZ_TIE_ORDER). */
  percents: Record<PresetKey, number>;
  primary: PresetKey;
  /** Runner-up style when it is within one point of the winner (and has at least one answer); otherwise null. */
  secondary: PresetKey | null;
  answered: number;
}

export function isPresetKey(v: unknown): v is PresetKey {
  return typeof v === 'string' && (QUIZ_STYLES as readonly string[]).includes(v);
}

/**
 * Deterministic scoring. Each answer is one PresetKey (+1). Ties for the top score go to the style chosen on the
 * last question (Q10, "what do you most want them to feel") when it is among the tied styles, otherwise to the first
 * tied style in QUIZ_TIE_ORDER. Unanswered slots (null) are ignored.
 */
export function scoreQuiz(answers: readonly (PresetKey | null | undefined)[]): QuizResult {
  const scores: Record<PresetKey, number> = { sweet: 0, funny: 0, 'long-distance': 0, coupons: 0 };
  let answered = 0;
  for (const a of answers.slice(0, QUIZ_QUESTION_COUNT)) {
    if (isPresetKey(a)) {
      scores[a] += 1;
      answered += 1;
    }
  }
  const last = answers[QUIZ_QUESTION_COUNT - 1];
  const rank = (k: PresetKey) => (k === last ? -1 : QUIZ_TIE_ORDER.indexOf(k));
  const ordered = [...QUIZ_STYLES].sort((a, b) => scores[b] - scores[a] || rank(a) - rank(b));
  const primary = ordered[0]!;
  const second = ordered[1]!;
  const secondary = scores[second] > 0 && scores[primary] - scores[second] <= 1 ? second : null;

  const percents: Record<PresetKey, number> = { sweet: 0, funny: 0, 'long-distance': 0, coupons: 0 };
  if (answered > 0) {
    const raw = QUIZ_STYLES.map((k) => ({ k, exact: (scores[k] * 100) / answered }));
    let used = 0;
    for (const r of raw) {
      percents[r.k] = Math.floor(r.exact);
      used += percents[r.k];
    }
    const byRemainder = [...raw].sort((a, b) => b.exact - Math.floor(b.exact) - (a.exact - Math.floor(a.exact)) || QUIZ_TIE_ORDER.indexOf(a.k) - QUIZ_TIE_ORDER.indexOf(b.k));
    for (let i = 0; used < 100 && i < byRemainder.length; i++, used++) percents[byRemainder[i]!.k] += 1;
  }
  return { scores, percents, primary, secondary, answered };
}

export function fillQuiz(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** Plain-text clipboard summary (never contains names, notes or anything the visitor typed). */
export function quizSummaryText(lang: QuizLang, result: QuizResult, url: string): string {
  const ui = QUIZ_UI[lang];
  const runner = result.secondary ? fillQuiz(ui.summaryRunner, { name: ui.styles[result.secondary].name }) : '';
  return fillQuiz(ui.summaryText, { name: ui.styles[result.primary].name, percent: result.percents[result.primary], runner, url });
}

/** Capsule creator link for a result: the free 3-day capsule with that style pre-filled (no entry paywall). */
export function quizCapsuleHref(creatorPath: string, key: PresetKey, days: 3 | 14 = 3): string {
  return `${creatorPath}#preset=${key}&days=${days}`;
}
