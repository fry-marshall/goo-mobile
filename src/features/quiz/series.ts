// The highway code in 5 series (Shallmar, 6/12): each one teaches a few things, then asks a quiz
// of QUIZ_ROUND questions drawn from its own questions. Offline, never from the API.
import type { QuizVisual } from '@/features/quiz/questions';

/** One thing to remember. `text` puts the key words between ** to show them in bold. */
export type LessonCard = {
  visuals: readonly QuizVisual[];
  title: string;
  text: string;
};

export type QuizSeries = {
  id: number;
  title: string;
  icon: QuizVisual;
  lesson: readonly LessonCard[];
  questionIds: readonly string[];
};

/** A series is passed from 6 / 8 (2 stars). */
export const PASS_SCORE = 6;

const sign = (name: Extract<QuizVisual, { sign: unknown }>['sign']): QuizVisual => ({
  sign: name,
});
const drawing = (
  name: Extract<QuizVisual, { illustration: unknown }>['illustration'],
): QuizVisual => ({ illustration: name });
const signs = (...names: string[]) => names.map((name) => `sign-${name}`);

export const QUIZ_SERIES: readonly QuizSeries[] = [
  {
    id: 1,
    title: 'Les panneaux de danger',
    icon: sign('danger'),
    lesson: [
      {
        visuals: [sign('danger')],
        title: 'Le triangle rouge = danger',
        text: 'Un panneau en triangle avec un bord rouge annonce **un danger plus loin**. Ralentissez et regardez bien.',
      },
      {
        visuals: [sign('virage-droite'), sign('virages'), sign('descente')],
        title: 'Virages et descentes',
        text: 'Le dessin montre le danger : virage, suite de virages, forte descente. **Ralentissez avant**, pas dedans.',
      },
      {
        visuals: [sign('cassis'), sign('ralentisseur'), sign('glissante')],
        title: 'La route change',
        text: 'Bosses et trous, dos-d’âne, route qui glisse (surtout quand il pleut). **Roulez doucement** et freinez en douceur.',
      },
      {
        visuals: [sign('enfants'), sign('pietons'), sign('animaux')],
        title: 'Des gens ou des animaux',
        text: 'Un enfant, un piéton ou un troupeau peut traverser. **Soyez prêt à vous arrêter.**',
      },
      {
        visuals: [sign('cedez-droite'), sign('intersection-prioritaire'), sign('feux')],
        title: 'Les carrefours',
        text: 'La croix : **ceux qui viennent de droite passent avant vous**. La grande flèche : vous passez en premier, mais restez prudent. Le feu : des feux arrivent.',
      },
    ],
    questionIds: [
      ...signs(
        'danger',
        'cedez-droite',
        'virage-droite',
        'virage-gauche',
        'virages',
        'cassis',
        'ralentisseur',
        'retrecie-droite',
        'retrecie',
        'glissante',
        'pont-mobile',
        'passage-niveau',
        'enfants',
        'pietons',
        'animaux',
        'animaux-sauvages',
        'descente',
        'feux',
        'double-sens',
        'chute-pierres',
        'berge',
        'vent',
        'intersection-prioritaire',
        'giratoire',
      ),
      'danger-triangle',
    ],
  },
  {
    id: 2,
    title: 'Les panneaux d’interdiction',
    icon: sign('sens-interdit'),
    lesson: [
      {
        visuals: [sign('circulation-interdite'), sign('sens-interdit')],
        title: 'Le rond rouge = interdit',
        text: 'Un rond avec un bord rouge **interdit quelque chose**. Rond blanc : personne n’entre. Rond rouge à barre blanche : sens interdit.',
      },
      {
        visuals: [sign('interdit-gauche'), sign('demi-tour-interdit'), sign('depasser-interdit')],
        title: 'Tourner, faire demi-tour, dépasser',
        text: 'Le dessin barré montre ce qui est interdit : tourner à gauche, faire demi-tour, **dépasser**.',
      },
      {
        visuals: [sign('stationnement-interdit'), sign('arret-interdit')],
        title: 'S’arrêter ou se garer',
        text: '**Une barre** : on peut s’arrêter un instant, pas se garer. **Une croix** : ni arrêt, ni stationnement, même pour déposer quelqu’un.',
      },
      {
        visuals: [sign('limite-50'), sign('hauteur')],
        title: 'Les chiffres',
        text: 'Dans un rond rouge, le chiffre est **une limite à ne pas dépasser** : la vitesse en km/h, ou la hauteur du véhicule en mètres.',
      },
      {
        visuals: [sign('fin-interdictions'), sign('fin-depasser'), sign('halte-police')],
        title: 'Fin d’interdiction, et la police',
        text: 'Les barres noires : **l’interdiction s’arrête ici**. Le panneau de police : **arrêtez-vous** au barrage.',
      },
    ],
    questionIds: signs(
      'circulation-interdite',
      'sens-interdit',
      'interdit-gauche',
      'demi-tour-interdit',
      'depasser-interdit',
      'halte-police',
      'stationnement-interdit',
      'arret-interdit',
      'moteur-interdit',
      'camions-interdits',
      'pietons-interdits',
      'motos-interdites',
      'klaxon-interdit',
      'hauteur',
      'limite-50',
      'cedez-sens-inverse',
      'fin-interdictions',
      'fin-depasser',
    ),
  },
  {
    id: 3,
    title: 'Les panneaux bleus',
    icon: sign('tourner-droite'),
    lesson: [
      {
        visuals: [sign('tourner-droite'), sign('tout-droit'), sign('contourner-droite')],
        title: 'Le rond bleu = obligation',
        text: 'Un rond bleu **donne un ordre** : tournez à droite, allez tout droit, passez à droite de l’obstacle.',
      },
      {
        visuals: [sign('vitesse-minimale'), sign('limite-50')],
        title: 'Rond bleu ou rond rouge ?',
        text: 'Chiffre dans un rond bleu : **vitesse minimale**. Chiffre dans un rond rouge : **vitesse maximale**.',
      },
      {
        visuals: [sign('parking'), sign('passage-pietons'), sign('arret-bus'), sign('taxis')],
        title: 'Le carré bleu = information',
        text: 'Un carré bleu **vous informe** : parking, passage pour piétons, arrêt de bus, station de taxis. Ne vous garez pas à l’arrêt de bus ni à la station de taxis.',
      },
      {
        visuals: [sign('priorite-sens-inverse'), sign('cedez-sens-inverse')],
        title: 'Le passage étroit',
        text: 'La flèche blanche, c’est vous : **vous passez en premier**. La flèche rouge, c’est vous : **vous attendez** ceux d’en face.',
      },
      {
        visuals: [sign('sens-unique'), sign('impasse')],
        title: 'Sens unique, impasse',
        text: 'Sens unique : **personne ne vient en face**. Impasse : la route n’a pas de sortie, il faudra faire demi-tour.',
      },
      {
        visuals: [sign('autoroute'), sign('tunnel')],
        title: 'Autoroute et tunnel',
        text: 'Sur l’autoroute : **pas de piétons, pas de demi-tour, pas d’arrêt** sur la route. Avant un tunnel : allumez vos feux.',
      },
    ],
    questionIds: signs(
      'tourner-droite',
      'contourner-droite',
      'tout-droit',
      'tout-droit-ou-gauche',
      'piste-cyclable',
      'vitesse-minimale',
      'allumez-feux',
      'fin-vitesse-minimale',
      'passage-pietons',
      'parking',
      'parking-payant',
      'vitesse-conseillee',
      'taxis',
      'arret-bus',
      'sens-unique',
      'impasse',
      'priorite-sens-inverse',
      'tunnel',
      'autoroute',
      'fin-autoroute',
    ),
  },
  {
    id: 4,
    title: 'Qui passe en premier ?',
    icon: drawing('stop'),
    lesson: [
      {
        visuals: [drawing('stop')],
        title: 'Le STOP',
        text: 'STOP veut dire **arrêt complet**, roues arrêtées, même si personne ne vient. Puis on repart si c’est libre.',
      },
      {
        visuals: [drawing('trafficLight')],
        title: 'Les feux',
        text: '**Rouge** : on attend le vert, même la nuit, même si la route est vide. **Orange** : on s’arrête, sauf si freiner serait dangereux.',
      },
      {
        visuals: [sign('cedez-droite'), sign('giratoire')],
        title: 'Carrefour et rond-point',
        text: 'Sans panneau ni feu : **celui qui vient de droite passe**. Au rond-point, le plus souvent, ceux qui sont déjà dedans passent : regardez les panneaux.',
      },
      {
        visuals: [sign('halte-police'), drawing('ambulance')],
        title: 'L’agent et les secours',
        text: 'Les gestes de l’agent **passent avant les feux et les panneaux**. Une ambulance avec sa sirène : mettez-vous sur le côté.',
      },
      {
        visuals: [sign('passage-pietons'), sign('enfants')],
        title: 'Les piétons',
        text: 'Au passage pour piétons, **le piéton passe en premier**. Un ballon sur la route, un gbaka arrêté : quelqu’un peut traverser.',
      },
      {
        visuals: [sign('depasser-interdit'), drawing('car')],
        title: 'Dépasser',
        text: 'On dépasse **par la gauche**, après les rétroviseurs et le clignotant. Jamais sur une ligne continue, jamais en haut d’une côte. Gardez de l’espace avec la voiture de devant.',
      },
    ],
    questionIds: [
      'stop',
      'orange-light',
      'red-light',
      'right-priority',
      'roundabout',
      'police-sign',
      'ambulance',
      'pedestrian-crossing',
      'pedestrian-ball',
      'bus-stop',
      'overtake-right',
      'overtake-hill',
      'overtake-line',
      'indicator',
      'distance',
    ],
  },
  {
    id: 5,
    title: 'Bien conduire, en sécurité',
    icon: drawing('seatBelt'),
    lesson: [
      {
        visuals: [drawing('seatBelt')],
        title: 'La ceinture',
        text: '**Tout le monde s’attache**, devant comme derrière, à chaque trajet. Un petit enfant voyage à l’arrière, dans un siège adapté. Jamais seul dans la voiture au soleil.',
      },
      {
        visuals: [drawing('phone')],
        title: 'Le téléphone',
        text: '**Jamais le téléphone en main** en conduisant, même pour lire un message. Lisez-le une fois garé.',
      },
      {
        visuals: [drawing('alcohol'), drawing('tired')],
        title: 'Alcool, sommeil, médicaments',
        text: 'Après avoir bu, **ne conduisez pas** : le café ne change rien, seul le temps fait baisser l’alcool. Sommeil : arrêtez-vous et faites une pause.',
      },
      {
        visuals: [sign('glissante')],
        title: 'La pluie',
        text: 'Quand il pleut, **ralentissez** et laissez plus d’espace devant. Les premières gouttes rendent la route très glissante. Route inondée : **ne passez pas**.',
      },
      {
        visuals: [sign('allumez-feux'), drawing('car')],
        title: 'La nuit',
        text: 'Quelqu’un arrive en face : **passez en codes**. Ébloui : ralentissez et regardez le bord droit de la route.',
      },
      {
        visuals: [sign('danger'), drawing('papers'), drawing('moto')],
        title: 'Panne, papiers, moto',
        text: 'En panne : **feux de détresse, puis triangle** bien en arrière. Gardez permis, carte grise et assurance. À moto, casque pour le conducteur et le passager.',
      },
    ],
    questionIds: [
      'seat-belt',
      'seat-belt-town',
      'child-front',
      'child-car',
      'phone',
      'phone-message',
      'alcohol',
      'alcohol-coffee',
      'tired',
      'long-trip',
      'medicines',
      'speed-rain',
      'rain-first',
      'flood',
      'night-lights',
      'night-dazzled',
      'breakdown',
      'branches',
      'tyres',
      'papers',
      'helmet',
      'moto-mirror',
      'horn-night',
    ],
  },
];

export function seriesById(id: number): QuizSeries | undefined {
  return QUIZ_SERIES.find((series) => series.id === id);
}
