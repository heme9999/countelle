/**
 * Native French and Spanish love-note libraries (same keys, same 14-note arc as the English sets in presets.ts:
 * note N is written for February N, 2027). Written by and for native readers — not translated line by line.
 * French uses "tu" (it is a note to a partner) and avoids gendered agreements so it works for any couple.
 *
 * `week` / `weekend` override notes in the 7-day (last 7) and 3-day (last 3) sets so a short capsule never
 * mentions fourteen days, two weeks or a halfway point (checked by FOURTEEN_DAY_WORDING_BY_LOCALE).
 */
import type { PresetKey, PresetNote } from './presets';

export interface LocalizedCategory {
  key: PresetKey;
  label: string;
  blurb: string;
  notes: PresetNote[];
  week: Record<number, PresetNote>;
  weekend: Record<number, PresetNote>;
}

const FR_SWEET_FINALE: PresetNote = {
  title: 'Joyeuse Saint-Valentin',
  message: 'Joyeuse Saint-Valentin, mon amour. Aucun mot ne suffira jamais à tout dire, alors voici la version courte : c’est toi. Ça a toujours été toi.',
};

export const FR_CATEGORIES: LocalizedCategory[] = [
  {
    key: 'sweet',
    label: 'Romantique',
    blurb: 'Des mots tendres et sincères, qui se souviennent des petits moments et disent ce qu’on oublie souvent de dire.',
    notes: [
      { title: 'La première enveloppe', message: 'Quatorze jours, quatorze petites raisons. Voici la première : avec toi, les journées ordinaires deviennent des souvenirs.' },
      { title: 'Ton rire', message: 'Je reconnaîtrais ton rire au milieu de la foule. C’est toujours mon son préféré, et je fais encore tout pour le provoquer.' },
      { title: 'Les petites attentions', message: 'Merci pour ces petites attentions que tu crois invisibles : le verre rempli, la dernière bouchée gardée pour moi, le « bien rentré ? » du soir. Je les vois. À chaque fois.' },
      { title: 'Notre rencontre', message: 'Je repense souvent à notre toute première conversation. Je ne savais pas encore que c’était le début de ma plus belle histoire.' },
      { title: 'Mon refuge', message: 'Quand le monde fait trop de bruit, c’est vers toi que je reviens. Merci d’être mon refuge.' },
      { title: 'Je t’admire', message: 'Je ne te le dis pas assez : je t’admire. Ta façon d’avancer, de te relever et de garder le cœur grand ouvert m’impressionne chaque jour.' },
      { title: 'Nos matins', message: 'Mes plus beaux souvenirs ne sont pas les grands moments. Ce sont les matins encore ensommeillés, le café qui refroidit et toi qui me racontes tes rêves.' },
      { title: 'À mi-chemin', message: 'À mi-chemin de la Saint-Valentin, je sais déjà que je manquerai d’enveloppes bien avant de manquer de raisons de t’aimer.' },
      { title: 'Ta main', message: 'J’aime la façon dont tu prends ma main sans y penser, comme si c’était la chose la plus naturelle du monde. Ça l’est.' },
      { title: 'Grandir ensemble', message: 'Nous ne sommes plus tout à fait ceux du début, et j’adore ça. J’aime ce que nous devenons ensemble.' },
      { title: 'Une promesse', message: 'Une promesse pour cette année : t’écouter mieux, te serrer plus longtemps et te rappeler plus souvent à quel point tu comptes pour moi.' },
      { title: 'Chez nous', message: 'Avant, « chez moi », c’était un endroit. Maintenant, c’est là où tu es, en train de parler trop vite de ce que tu aimes.' },
      { title: 'Plus qu’une nuit', message: 'Plus qu’une nuit. Demain, c’est notre jour, mais pour être honnête, chaque jour avec toi a déjà un petit air de Saint-Valentin.' },
      { title: 'Joyeuse Saint-Valentin', message: 'Joyeuse Saint-Valentin, mon amour. Quatorze mots ne suffiront jamais à tout dire, alors voici la version courte : c’est toi. Ça a toujours été toi.' },
    ],
    week: {
      0: { title: 'Plus qu’une semaine', message: 'Une semaine avant la Saint-Valentin, et voici la première enveloppe. Je sais déjà que je manquerai d’enveloppes bien avant de manquer de raisons de t’aimer.' },
      6: FR_SWEET_FINALE,
    },
    weekend: {
      0: { title: 'Le week-end des amoureux', message: 'C’est officiellement le week-end de la Saint-Valentin, et je voulais qu’il commence par ces mots : avec toi, les journées ordinaires deviennent des souvenirs.' },
      2: FR_SWEET_FINALE,
    },
  },
  {
    key: 'funny',
    label: 'Complicité & Humour',
    blurb: 'Des mots taquins pour les couples qui s’aiment à coups de blagues, de fous rires et de couette volée.',
    notes: [
      { title: 'Avertissement', message: 'Avertissement : pendant quatorze jours, tu vas recevoir des compliments obligatoires. Toute résistance est inutile. Pense à t’hydrater.' },
      { title: 'Rapport couette', message: 'Rapport officiel : tu m’as volé la couette 4 fois cette nuit. J’ai décidé de t’aimer quand même. Ce mot a valeur de contrat.' },
      { title: 'La dernière frite', message: 'Je partagerais ma dernière frite avec toi. En râlant, très fort, mais je la partagerais. C’est comme ça que tu sais que c’est sérieux.' },
      { title: 'Classement officiel', message: 'Flash spécial : tu gardes la 1re place de mon classement des personnes avec qui je voudrais vivre une panne d’ascenseur.' },
      { title: 'Le bouton « répéter »', message: 'Je t’aime encore plus que tu n’aimes appuyer sur « répéter » le matin. Et ça fait BEAUCOUP d’amour.' },
      { title: 'Notre conversation', message: 'Si notre amour était un groupe WhatsApp, ce serait juste toi et moi en train de nous envoyer des mèmes à 1 h du matin en appelant ça « du temps de qualité ».' },
      { title: 'Bizarres ensemble', message: 'Merci d’être exactement aussi bizarre qu’il faut. Les gens normaux ne comprendraient pas nos blagues, tant pis pour eux.' },
      { title: 'Mi-parcours', message: 'Mi-parcours ! Tu as survécu à sept mots doux. Encore sept autres. Tiens bon.' },
      { title: 'La télécommande', message: 'Tu es la seule personne à qui je donnerais la télécommande sans négocier. Ne me fais pas regretter cette déclaration publique.' },
      { title: 'Confiance absolue', message: 'Je te confierais mes plantes, le code de mon téléphone et la dernière part de pizza. Par ordre croissant de difficulté.' },
      { title: 'Tes pas de danse', message: 'Tes pas de danse sont discutables, et je n’en changerais aucun. Boum dans la cuisine ce soir ? Apporte tes pires mouvements.' },
      { title: 'Petit tracteur', message: 'Je t’aime même quand tu ronfles comme un petit tracteur. Surtout à ce moment-là, en fait : ça veut dire que tu es là, tout près.' },
      { title: 'Compte à rebours', message: 'Plus qu’un jour. Je m’entraîne à faire ma tête surprise pour demain. Elle a encore besoin de travail. Merci de jouer le jeu.' },
      { title: 'Joyeuse Saint-Valentin', message: 'Joyeuse Saint-Valentin à mon humain préféré, à qui je pique toujours des frites, et à la seule personne qui rit à toutes mes blagues. Enfin, presque toutes.' },
    ],
    week: {
      0: { title: 'Avertissement', message: 'Avertissement : pendant sept jours, tu vas recevoir des compliments obligatoires. Toute résistance est inutile. Pense à t’hydrater.' },
    },
    weekend: {
      0: { title: 'Avertissement du week-end', message: 'Avertissement : ce week-end de la Saint-Valentin comprend trois jours de compliments obligatoires. Toute résistance est inutile. Pense à t’hydrater.' },
    },
  },
  {
    key: 'long-distance',
    label: 'À Distance',
    blurb: 'Pour les couples séparés par des kilomètres ou des fuseaux horaires : le manque, les appels du soir et le compte à rebours jusqu’aux retrouvailles.',
    notes: [
      { title: 'Malgré les kilomètres', message: 'Les kilomètres entre nous sont bien réels, mais ceci aussi : chaque journée commence par moi qui me demande ce que tu es en train de faire.' },
      { title: 'Fuseaux horaires', message: 'Chez toi, il est une autre heure, mais je pense à toi dans tous les fuseaux horaires.' },
      { title: 'Nos appels', message: 'Merci pour chaque appel tardif, chaque « encore une minute » et chaque fois où le sommeil t’a coupé la parole. Je chéris tout ça.' },
      { title: 'Le même ciel', message: 'Ce soir, lève les yeux. Nous sommes sous le même ciel, et la distance paraît un peu moins grande.' },
      { title: 'Nos petits rituels', message: 'Les textos du matin, les vocaux du soir, les chansons qu’on s’envoie : nos petits rituels me prouvent qu’on forme une équipe.' },
      { title: 'Ça en vaut la peine', message: 'On me demande si la distance est difficile. Oui. Et tu vaux chacun de ces kilomètres.' },
      { title: 'La prochaine fois', message: 'Je tiens une liste de tout ce qu’on fera quand on sera de nouveau ensemble. Elle s’allonge. Il va nous falloir des retrouvailles beaucoup plus longues.' },
      { title: 'À mi-chemin', message: 'À mi-chemin de la Saint-Valentin. À mi-chemin du prochain câlin. Je compte les deux.' },
      { title: 'Ta voix', message: 'Certains jours, ta voix au téléphone est le meilleur moment de ma journée. Merci de toujours décrocher.' },
      { title: 'Ta patience', message: 'Merci pour ta patience avec le Wi-Fi capricieux, les appels manqués et mes calculs de décalage horaire catastrophiques. Tu rends les moments difficiles plus légers.' },
      { title: 'Si je tenais dans une enveloppe', message: 'Si je tenais dans une enveloppe, je serais dans ta boîte aux lettres depuis des semaines. Ce mot fera l’affaire en attendant.' },
      { title: 'Un jour', message: 'Un jour, on n’aura plus besoin de compte à rebours ni de calendrier pour se voir. D’ici là, je continue de compter.' },
      { title: 'Presque', message: 'Demain, c’est la Saint-Valentin. La distance ne change rien à ce que je ressens pour toi ; elle me montre seulement à quel point notre lien est solide.' },
      { title: 'Joyeuse Saint-Valentin', message: 'Joyeuse Saint-Valentin, de loin et de tout près à la fois. Tu as tout mon cœur, peu importe les kilomètres.' },
    ],
    week: {
      0: { title: 'Plus qu’une semaine', message: 'Plus qu’une semaine avant la Saint-Valentin, et une semaine de moins avant le prochain câlin. Je compte les deux.' },
    },
    weekend: {
      0: { title: 'Le week-end des amoureux', message: 'C’est le week-end de la Saint-Valentin et des kilomètres nous séparent, mais cette enveloppe prouve que je suis là avec toi, jusqu’à dimanche.' },
    },
  },
  {
    key: 'coupons',
    label: 'Bons pour un Rendez-vous',
    blurb: 'Chaque mot est une petite promesse à échanger : une idée de sortie, un service ou une soirée cocooning à partager.',
    notes: [
      { title: 'Petit-déjeuner au lit', message: 'Ce mot vaut un petit-déjeuner au lit le matin de ton choix. Crêpes, café et zéro vaisselle pour toi.' },
      { title: 'Soirée film', message: 'Bon pour une soirée film : tu choisis le film, je fais le pop-corn et je ne touche pas une seule fois à mon téléphone.' },
      { title: 'Nuit étoilée', message: 'Bon pour une soirée à regarder les étoiles : plaids, boissons chaudes et un ciel rempli de vœux à faire.' },
      { title: 'Duel en cuisine', message: 'Bon pour un duel en cuisine. Chacun prépare un plat, on juge tous les deux, et on gagne tous les deux puisqu’on mange tout.' },
      { title: 'Massage', message: 'Bon pour 20 minutes de massage des épaules, sans discussion et sans regarder l’heure.' },
      { title: 'Balade à deux', message: 'Bon pour une longue balade où tu veux. Téléphones dans la poche, juste nous deux et tout ce qu’on aura envie de se dire.' },
      { title: 'Joker corvée', message: 'Bon pour une corvée de ton choix, faite par moi, avec le sourire. Enfin, presque toujours avec le sourire.' },
      { title: 'Comme la première fois', message: 'Bon pour rejouer notre premier rendez-vous. Même endroit si possible, même trac si on y arrive, et une bien meilleure fin.' },
      { title: 'Soirée jeux', message: 'Bon pour une soirée jeux de société. Qui perd prépare le dessert. Je te préviens : j’ai bien l’intention de gagner.' },
      { title: 'Pique-nique', message: 'Bon pour un pique-nique : au parc s’il fait doux, sur le tapis du salon s’il fait froid.' },
      { title: 'L’après-midi « oui »', message: 'Bon pour un après-midi où je dis oui à tout : tu proposes le programme, j’accepte (dans la limite du raisonnable et du budget).' },
      { title: 'Playlist', message: 'Bon pour une playlist rien que pour toi, et un slow dans la cuisine sur la dernière chanson.' },
      { title: 'Grasse matinée', message: 'Bon pour une grasse matinée pendant que je m’occupe de tout le reste. Reste au lit aussi longtemps que tu veux.' },
      { title: 'Notre soirée', message: 'Joyeuse Saint-Valentin ! Ce dernier mot vaut une soirée en amoureux entièrement organisée par moi. Tenue exigée : toi, avec le sourire.' },
    ],
    week: {},
    weekend: {
      0: { title: 'Coup d’envoi du week-end', message: 'Bon pour un dîner à emporter de ton choix vendredi soir, pour lancer le week-end de la Saint-Valentin. Je commande, je vais le chercher, tu te détends.' },
    },
  },
];

const ES_SWEET_FINALE: PresetNote = {
  title: 'Feliz San Valentín',
  message: 'Feliz San Valentín, mi amor. Ningún mensaje podría decirlo todo, así que aquí va la versión corta: eres tú. Siempre has sido tú.',
};

export const ES_CATEGORIES: LocalizedCategory[] = [
  {
    key: 'sweet',
    label: 'Romántico',
    blurb: 'Mensajes tiernos y sinceros que recuerdan los pequeños momentos y dicen lo que a veces se queda sin decir.',
    notes: [
      { title: 'El primer sobre', message: 'Catorce días, catorce pequeñas razones. Aquí va la primera: contigo, los días normales se convierten en algo que vale la pena recordar.' },
      { title: 'Tu risa', message: 'Reconocería tu risa en una sala llena de gente. Sigue siendo mi sonido favorito, y todavía intento provocarla a propósito.' },
      { title: 'Los pequeños detalles', message: 'Gracias por esos detalles que crees que nadie nota: el vaso que vuelves a llenar, el último bocado que me guardas, el «¿llegaste bien?» de cada noche. Yo los noto. Siempre.' },
      { title: 'El día que nos conocimos', message: 'Todavía pienso en la primera vez que hablamos. No tenía ni idea de que esa conversación era el comienzo de mi historia favorita.' },
      { title: 'Mi lugar seguro', message: 'Cuando el mundo hace demasiado ruido, tú eres la calma a la que vuelvo. Gracias por ser mi lugar seguro.' },
      { title: 'Te admiro', message: 'No te lo digo lo suficiente: te admiro. Tu manera de seguir adelante, de volver a intentarlo y de no perder la ternura me inspira cada día.' },
      { title: 'Las mañanas', message: 'Muchos de mis recuerdos favoritos no son grandes momentos. Son mañanas con sueño, café que se enfría y tú contándome lo que soñaste.' },
      { title: 'A mitad de camino', message: 'Vamos a mitad de camino hacia San Valentín y ya sé que me quedaré sin sobres mucho antes de quedarme sin cosas que amo de ti.' },
      { title: 'Tu mano', message: 'Me encanta cómo me tomas de la mano sin pensarlo, como si fuera lo más natural del mundo. Porque lo es.' },
      { title: 'Crecer juntos', message: 'Ya no somos las mismas personas que cuando empezamos, y me encanta. Me encanta en quiénes nos estamos convirtiendo juntos.' },
      { title: 'Una promesa', message: 'Una promesa para este año: escucharte mejor, abrazarte más tiempo y recordarte más a menudo lo mucho que me importas.' },
      { title: 'Hogar', message: 'Antes, mi hogar era un lugar. Ahora es donde tú estés, hablando muy rápido de algo que te apasiona.' },
      { title: 'Ya casi', message: 'Solo queda una noche. Mañana es nuestro día, pero, la verdad, cada día contigo ya se siente un poco como San Valentín.' },
      { title: 'Feliz San Valentín', message: 'Feliz San Valentín, mi amor. Catorce mensajes nunca podrían decirlo todo, así que aquí va la versión corta: eres tú. Siempre has sido tú.' },
    ],
    week: {
      0: { title: 'Falta una semana', message: 'Falta una semana para San Valentín y este es el primer sobre. Ya sé que me quedaré sin sobres mucho antes de quedarme sin cosas que amo de ti.' },
      6: ES_SWEET_FINALE,
    },
    weekend: {
      0: { title: 'Fin de semana de San Valentín', message: 'Por fin es el fin de semana de San Valentín y quería que empezara contigo leyendo esto: contigo, los días normales se convierten en algo que vale la pena recordar.' },
      2: ES_SWEET_FINALE,
    },
  },
  {
    key: 'funny',
    label: 'Divertido',
    blurb: 'Mensajes juguetones para parejas que se demuestran el amor con bromas, chistes internos y robos de manta.',
    notes: [
      { title: 'Aviso', message: 'Aviso: durante los próximos catorce días recibirás piropos obligatorios. Resistirse es inútil. No olvides beber agua.' },
      { title: 'Informe de la manta', message: 'Informe oficial: anoche me robaste la manta 4 veces. He decidido quererte igual. Este mensaje tiene validez legal.' },
      { title: 'El último trozo', message: 'Compartiría contigo mi último trozo de chocolate. Me quejaría, y mucho, pero lo compartiría. Así sabes que va en serio.' },
      { title: 'Ranking oficial', message: 'Última hora: sigues en el puesto n.º 1 de mi lista de personas con las que compartiría un ascensor averiado.' },
      { title: 'Cinco minutitos más', message: 'Te quiero más de lo que tú quieres el botón de «cinco minutitos más». Y eso es MUCHO amor.' },
      { title: 'Nuestro chat', message: 'Si nuestro amor fuera un grupo de WhatsApp, seríamos solo tú y yo mandándonos memes a la 1 de la madrugada y llamándolo «tiempo de calidad».' },
      { title: 'Raros juntos', message: 'Gracias por tener la dosis justa de rareza. La gente normal no entendería nuestras bromas, y ellos se lo pierden.' },
      { title: 'Mitad del camino', message: '¡Mitad del camino! Has sobrevivido a siete mensajes de cariño. Quedan siete más. Aguanta.' },
      { title: 'El sofá', message: 'Eres la única persona a la que le cedería el sofá entero sin pelear. No me hagas arrepentirme de esta declaración pública.' },
      { title: 'Confianza total', message: 'Te confiaría mis plantas, la contraseña de mi teléfono y la última porción de pizza. En ese orden de dificultad.' },
      { title: 'Tus pasos de baile', message: 'Tus pasos de baile son cuestionables y no cambiaría ni uno. ¿Fiesta en la cocina esta noche? Trae tus peores movimientos.' },
      { title: 'Tractorcito', message: 'Te quiero incluso cuando roncas como un tractorcito. Sobre todo entonces, de hecho: significa que estás aquí, a mi lado.' },
      { title: 'Cuenta atrás', message: 'Queda un día. Estoy ensayando mi cara de sorpresa para mañana. Todavía necesita trabajo. Finge que te impresiona.' },
      { title: 'Feliz San Valentín', message: 'Feliz San Valentín a mi persona favorita, mi compañía oficial de antojos y la única que se ríe de todos mis chistes. Bueno, de casi todos.' },
    ],
    week: {
      0: { title: 'Aviso', message: 'Aviso: durante los próximos siete días recibirás piropos obligatorios. Resistirse es inútil. No olvides beber agua.' },
    },
    weekend: {
      0: { title: 'Aviso de fin de semana', message: 'Aviso: este fin de semana de San Valentín incluye tres días de piropos obligatorios. Resistirse es inútil. No olvides beber agua.' },
    },
  },
  {
    key: 'long-distance',
    label: 'A Distancia',
    blurb: 'Para parejas separadas por kilómetros o husos horarios: extrañarse, las llamadas nocturnas y la cuenta atrás para volver a verse.',
    notes: [
      { title: 'A kilómetros', message: 'Los kilómetros entre nosotros son reales, pero esto también: cada día empieza conmigo preguntándome qué estarás haciendo.' },
      { title: 'Husos horarios', message: 'Donde estás tú es otra hora, pero pienso en ti en todos los husos horarios.' },
      { title: 'Nuestras llamadas', message: 'Gracias por cada llamada a deshoras, cada «un minuto más» y cada vez que el sueño te ganó en plena frase. Guardo todo eso como un tesoro.' },
      { title: 'El mismo cielo', message: 'Esta noche, mira hacia arriba. Estamos bajo el mismo cielo, y eso hace que la distancia parezca un poco más pequeña.' },
      { title: 'Pequeños rituales', message: 'Los mensajes de buenos días, los audios de buenas noches, las canciones que nos mandamos: nuestros pequeños rituales me recuerdan que somos un equipo.' },
      { title: 'Vale la pena', message: 'La gente me pregunta si la distancia es difícil. Lo es. Y tú vales cada kilómetro.' },
      { title: 'La próxima visita', message: 'Tengo una lista de todo lo que haremos cuando volvamos a estar juntos. Cada vez es más larga. Vamos a necesitar una visita mucho más larga.' },
      { title: 'A mitad de camino', message: 'A mitad de camino de San Valentín. A mitad de camino del próximo abrazo. Cuento las dos cosas.' },
      { title: 'Tu voz', message: 'Hay días en que tu voz al teléfono es lo mejor de mi día. Gracias por contestar siempre.' },
      { title: 'Paciencia', message: 'Gracias por tu paciencia con el wifi que falla, las llamadas perdidas y mis cálculos de zona horaria desastrosos. Haces que lo difícil sea más fácil.' },
      { title: 'Si cupiera en un sobre', message: 'Si cupiera en un sobre, ya estaría en tu buzón desde hace semanas. Mientras tanto, este mensaje tendrá que bastar.' },
      { title: 'Algún día', message: 'Algún día no necesitaremos cuentas regresivas ni calendarios para vernos. Hasta entonces, seguiré contando.' },
      { title: 'Casi', message: 'Mañana es San Valentín. La distancia no cambia lo mucho que te quiero; solo me demuestra lo fuerte que es lo nuestro.' },
      { title: 'Feliz San Valentín', message: 'Feliz San Valentín desde lejos y, a la vez, desde muy cerca. Tienes todo mi corazón, sin importar los kilómetros.' },
    ],
    week: {
      0: { title: 'Falta una semana', message: 'Falta una semana para San Valentín y una semana menos para el próximo abrazo. Cuento las dos cosas.' },
    },
    weekend: {
      0: { title: 'Fin de semana de San Valentín', message: 'Es el fin de semana de San Valentín y nos separan muchos kilómetros, pero este sobre demuestra que estoy ahí contigo, contando los días hasta el domingo.' },
    },
  },
  {
    key: 'coupons',
    label: 'Vales para Citas',
    blurb: 'Cada mensaje es una pequeña promesa canjeable: una idea de cita, un favor o una noche tranquila en casa para disfrutar juntos.',
    notes: [
      { title: 'Desayuno en la cama', message: 'Este mensaje vale por un desayuno en la cama la mañana que tú elijas. Café, pan recién tostado y cero platos que lavar para ti.' },
      { title: 'Noche de peli', message: 'Vale por una noche de película: tú eliges la peli, yo hago las palomitas y no miro el teléfono ni una vez.' },
      { title: 'Noche de estrellas', message: 'Vale por una noche mirando las estrellas: mantas, algo calentito para beber y un cielo lleno de deseos por pedir.' },
      { title: 'Duelo de cocina', message: 'Vale por un duelo de cocina en casa. Cada uno prepara un plato, los dos juzgamos y los dos ganamos, porque nos lo comemos todo.' },
      { title: 'Masaje', message: 'Vale por un masaje de hombros de 20 minutos, sin preguntas y sin discutir el tiempo.' },
      { title: 'Paseo sin prisa', message: 'Vale por un paseo largo a donde quieras. Teléfonos en el bolsillo, solo tú, yo y lo que nos apetezca contar.' },
      { title: 'Pase de tareas', message: 'Vale por una tarea de casa a tu elección, hecha por mí y con alegría. Bueno, casi siempre con alegría.' },
      { title: 'Nuestra primera cita', message: 'Vale por repetir nuestra primera cita. El mismo sitio si se puede, los mismos nervios si nos salen, y un final mucho mejor.' },
      { title: 'Juegos de mesa', message: 'Vale por una noche de juegos de mesa. Quien pierda prepara el postre. Te aviso desde ya: pienso ganar.' },
      { title: 'Pícnic', message: 'Vale por un pícnic: en el parque si hace buen tiempo, en el suelo del salón si no.' },
      { title: 'La tarde del sí', message: 'Vale por una tarde del «sí»: tú propones el plan y yo digo que sí (dentro de lo razonable y del presupuesto).' },
      { title: 'Playlist', message: 'Vale por una lista de canciones hecha solo para ti, y un baile lento en la cocina con la última.' },
      { title: 'Dormir hasta tarde', message: 'Vale por una mañana para dormir hasta tarde mientras yo me encargo de todo lo demás. Quédate en la cama todo lo que quieras.' },
      { title: 'Nuestra cita', message: '¡Feliz San Valentín! Este último mensaje vale por una cita organizada de principio a fin por mí. Código de vestimenta: tú, sonriendo.' },
    ],
    week: {},
    weekend: {
      0: { title: 'Arranque del fin de semana', message: 'Vale por una cena para llevar a tu elección el viernes por la noche, para arrancar el fin de semana de San Valentín. Yo la pido, yo la recojo, tú descansas.' },
    },
  },
];
