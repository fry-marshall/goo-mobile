// Offline, never from the API (section 11).
import type { RoadSign } from '@/features/quiz/road-signs';

export type QuizAnswer = { id: string; label: string; correct: boolean };

/** Drawings in the style of a road sign, for the rules no real sign shows. */
export type QuizIllustration =
  | 'stop'
  | 'trafficLight'
  | 'seatBelt'
  | 'phone'
  | 'alcohol'
  | 'car'
  | 'moto'
  | 'ambulance'
  | 'papers'
  | 'tired';

/** A real road sign, or a drawing for the questions about the rules. */
export type QuizVisual = { sign: RoadSign } | { illustration: QuizIllustration };

export type QuizQuestion = {
  id: string;
  visual: QuizVisual;
  question: string;
  answers: readonly QuizAnswer[];
  explanation: string;
};

/** How many questions one game asks, drawn from the whole bank. */
export const QUIZ_ROUND = 10;

const SIGN_QUESTION = 'Que veut dire ce panneau ?';
const ANSWER_IDS = ['a', 'b', 'c'] as const;

/** The right answer takes a place that depends on the id, so it is not always first. */
function placeOf(id: string, count: number): number {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) % 997;
  return hash % count;
}

function build(
  id: string,
  visual: QuizVisual,
  question: string,
  right: string,
  wrongs: readonly string[],
  explanation: string,
): QuizQuestion {
  const labels = [...wrongs];
  const place = placeOf(id, wrongs.length + 1);
  labels.splice(place, 0, right);
  return {
    id,
    visual,
    question,
    explanation,
    answers: labels.map((label, index) => ({
      id: ANSWER_IDS[index] ?? String(index),
      label,
      correct: index === place,
    })),
  };
}

/** "Que veut dire ce panneau ?" for a real sign. */
function sign(
  name: RoadSign,
  right: string,
  wrongs: readonly string[],
  explanation: string,
  question: string = SIGN_QUESTION,
): QuizQuestion {
  return build(`sign-${name}`, { sign: name }, question, right, wrongs, explanation);
}

function rule(
  id: string,
  visual: QuizVisual,
  question: string,
  right: string,
  wrongs: readonly string[],
  explanation: string,
): QuizQuestion {
  return build(id, visual, question, right, wrongs, explanation);
}

const DANGER_SIGNS: readonly QuizQuestion[] = [
  sign(
    'danger',
    'Attention, un danger arrive',
    ['Interdit de passer', 'Parking autorisé'],
    'Le triangle avec un bord rouge annonce toujours un danger. Ralentissez et regardez bien.',
  ),
  sign(
    'cedez-droite',
    'Carrefour : laissez passer ceux qui viennent de droite',
    ['Carrefour : vous êtes prioritaire', 'Route fermée'],
    'La croix dans le triangle : au carrefour, ceux qui arrivent de droite passent avant vous.',
  ),
  sign(
    'virage-droite',
    'Virage dangereux à droite',
    ['Virage dangereux à gauche', 'Tournez à droite obligatoirement'],
    'Le virage part à droite. Ralentissez avant le virage, pas dedans.',
  ),
  sign(
    'virage-gauche',
    'Virage dangereux à gauche',
    ['Virage dangereux à droite', 'Interdit de tourner à gauche'],
    'Le virage part à gauche. Ralentissez avant et restez bien sur votre voie.',
  ),
  sign(
    'virages',
    'Plusieurs virages, le premier à droite',
    ['Route glissante', 'Un seul virage à gauche'],
    'Une suite de virages arrive. Gardez une vitesse basse jusqu’à la fin.',
  ),
  sign(
    'cassis',
    'Route abîmée, avec des bosses ou des trous',
    ['Ralentisseur devant une école', 'Route glissante'],
    'Des bosses ou des creux arrivent. Ralentissez pour ne pas abîmer la voiture.',
  ),
  sign(
    'ralentisseur',
    'Ralentisseur (dos-d’âne)',
    ['Pont étroit', 'Fin de la route goudronnée'],
    'Une bosse est posée exprès sur la route. Passez doucement.',
  ),
  sign(
    'retrecie-droite',
    'La route devient plus étroite à droite',
    ['La route s’élargit', 'Voie réservée aux motos'],
    'La route se resserre du côté droit. Ralentissez et laissez de la place.',
  ),
  sign(
    'retrecie',
    'La route devient plus étroite des deux côtés',
    ['Deux voies en sens unique', 'Pont mobile'],
    'La route se resserre. Ralentissez et faites attention aux véhicules en face.',
  ),
  sign(
    'glissante',
    'Route glissante',
    ['Virages successifs', 'Route en travaux'],
    'La route peut glisser, surtout quand il pleut. Roulez doucement et freinez en douceur.',
  ),
  sign(
    'pont-mobile',
    'Pont mobile',
    ['Descente vers l’eau', 'Route inondée'],
    'Un pont qui peut se lever arrive. Préparez-vous à vous arrêter.',
  ),
  sign(
    'passage-niveau',
    'Voie ferrée sans barrière',
    ['Gare toute proche', 'Voie ferrée avec barrière'],
    'Un train peut passer et il n’y a pas de barrière. Ralentissez, regardez et écoutez.',
  ),
  sign(
    'enfants',
    'Attention aux enfants',
    ['Passage pour piétons', 'Aire de jeux interdite'],
    'Une école ou un endroit avec des enfants est proche. Ralentissez, un enfant peut traverser.',
  ),
  sign(
    'pietons',
    'Passage pour piétons plus loin',
    ['Interdit aux piétons', 'Zone piétonne'],
    'Des piétons peuvent traverser plus loin. Soyez prêt à vous arrêter.',
  ),
  sign(
    'animaux',
    'Des animaux peuvent traverser (bœufs, moutons…)',
    ['Marché aux bestiaux', 'Interdit aux animaux'],
    'Des troupeaux peuvent traverser la route. Ralentissez, surtout hors de la ville.',
  ),
  sign(
    'animaux-sauvages',
    'Des animaux sauvages peuvent traverser',
    ['Parc animalier', 'Chasse interdite'],
    'Un animal sauvage peut surgir. Ralentissez, surtout la nuit.',
  ),
  sign(
    'descente',
    'Descente dangereuse',
    ['Montée dangereuse', 'Route glissante'],
    'La route descend fort. Prenez un petit rapport et ne gardez pas le pied sur le frein.',
  ),
  sign(
    'feux',
    'Feux tricolores plus loin',
    ['Carrefour sans feux', 'Fin des feux'],
    'Des feux arrivent. Soyez prêt à vous arrêter.',
  ),
  sign(
    'double-sens',
    'La route redevient à double sens',
    ['Sens unique', 'Dépassement autorisé'],
    'Des voitures peuvent maintenant venir en face. Restez bien à droite.',
  ),
  sign(
    'chute-pierres',
    'Des pierres peuvent tomber',
    ['Travaux sur la route', 'Carrière toute proche'],
    'Des pierres peuvent tomber de la colline. Roulez prudemment et ne vous arrêtez pas là.',
  ),
  sign(
    'berge',
    'La route arrive au bord de l’eau',
    ['Station de lavage', 'Route inondée tous les jours'],
    'La route finit au bord d’une rivière ou d’un quai. Attention à ne pas tomber à l’eau.',
  ),
  sign(
    'vent',
    'Fort vent de côté',
    ['Aéroport proche', 'Station-service'],
    'Le vent peut pousser la voiture. Tenez bien le volant et ralentissez.',
  ),
  sign(
    'intersection-prioritaire',
    'Carrefour où vous êtes prioritaire',
    ['Laissez passer ceux de droite', 'Route barrée'],
    'Vous passez en premier au carrefour, mais restez prudent.',
  ),
  sign(
    'giratoire',
    'Rond-point plus loin',
    ['Demi-tour obligatoire', 'Fin de la route'],
    'Un rond-point arrive. Ceux qui sont déjà dedans passent souvent en premier.',
  ),
];

const FORBIDDEN_SIGNS: readonly QuizQuestion[] = [
  sign(
    'circulation-interdite',
    'Personne ne peut rouler sur cette route',
    ['Route sans danger', 'Fin de toutes les interdictions'],
    'Le rond blanc avec un bord rouge : aucun véhicule ne peut entrer, dans les deux sens.',
  ),
  sign(
    'sens-interdit',
    'Sens interdit : n’entrez pas',
    ['Parking interdit', 'Route en travaux'],
    'Le rond rouge avec une barre blanche : vous ne pouvez pas entrer de ce côté.',
  ),
  sign(
    'interdit-gauche',
    'Interdit de tourner à gauche',
    ['Tournez à gauche obligatoirement', 'Virage à gauche'],
    'Au prochain carrefour, vous ne pouvez pas tourner à gauche.',
  ),
  sign(
    'demi-tour-interdit',
    'Demi-tour interdit',
    ['Rond-point', 'Tournez à gauche'],
    'Vous ne pouvez pas faire demi-tour ici.',
  ),
  sign(
    'depasser-interdit',
    'Interdit de dépasser',
    ['Deux voies pour dépasser', 'Garage tout proche'],
    'Les deux voitures dans le rond rouge : ne dépassez pas les autres véhicules à moteur.',
  ),
  sign(
    'halte-police',
    'Barrage de police : arrêtez-vous',
    ['Commissariat à droite', 'Police interdite'],
    'Arrêtez-vous au barrage et attendez qu’on vous dise de repartir.',
  ),
  sign(
    'stationnement-interdit',
    'Interdit de se garer',
    ['Interdit de s’arrêter et de se garer', 'Parking gratuit'],
    'Une barre : vous pouvez vous arrêter un instant, mais pas vous garer.',
  ),
  sign(
    'arret-interdit',
    'Interdit de s’arrêter et de se garer',
    ['Interdit de se garer seulement', 'Croisement de routes'],
    'Une croix : ni arrêt, ni stationnement, même pour déposer quelqu’un.',
  ),
  sign(
    'moteur-interdit',
    'Interdit aux voitures et aux motos',
    ['Parking pour motos', 'Garage auto'],
    'Aucun véhicule à moteur ne peut entrer.',
  ),
  sign(
    'camions-interdits',
    'Interdit aux camions de marchandises',
    ['Parking pour camions', 'Livraisons autorisées'],
    'Les camions qui transportent des marchandises ne peuvent pas passer.',
  ),
  sign(
    'pietons-interdits',
    'Interdit aux piétons',
    ['Passage pour piétons', 'Zone piétonne'],
    'Les personnes à pied ne peuvent pas passer ici.',
  ),
  sign(
    'motos-interdites',
    'Interdit aux motos',
    ['Parking motos', 'Course de motos'],
    'Les motos ne peuvent pas passer ici.',
  ),
  sign(
    'klaxon-interdit',
    'Interdit de klaxonner',
    ['Klaxonnez avant le virage', 'Radio interdite'],
    'Près des hôpitaux surtout : pas de klaxon, sauf danger immédiat.',
  ),
  sign(
    'hauteur',
    'Interdit aux véhicules de plus de 3,5 m de haut',
    ['Vitesse limitée à 35', 'Interdit au-dessus de 3,5 tonnes'],
    'Le pont ou le tunnel est bas : un véhicule de plus de 3,5 m de haut ne passe pas.',
  ),
  sign(
    'limite-50',
    'Pas plus de 50 km/h',
    ['Au moins 50 km/h', 'Route numéro 50'],
    'Le chiffre dans le rond rouge, c’est la vitesse à ne pas dépasser.',
  ),
  sign(
    'cedez-sens-inverse',
    'Laissez passer ceux qui viennent en face',
    ['Vous passez en premier', 'Route à sens unique'],
    'Le passage est étroit. La flèche rouge, c’est vous : vous attendez.',
  ),
  sign(
    'fin-interdictions',
    'Fin de toutes les interdictions',
    ['Route fermée', 'Fin de la ville'],
    'Les interdictions d’avant ne comptent plus (vitesse, dépassement…).',
  ),
  sign(
    'fin-depasser',
    'Vous pouvez de nouveau dépasser',
    ['Interdit de dépasser', 'Fin de l’autoroute'],
    'La barre noire marque la fin de l’interdiction de dépasser.',
  ),
];

const OBLIGATION_SIGNS: readonly QuizQuestion[] = [
  sign(
    'tourner-droite',
    'Tournez à droite obligatoirement',
    ['Interdit de tourner à droite', 'Virage à droite'],
    'Le rond bleu donne un ordre : ici, vous devez tourner à droite.',
  ),
  sign(
    'contourner-droite',
    'Passez à droite de l’obstacle',
    ['Tournez à droite au carrefour', 'Descente dangereuse'],
    'La flèche vers le bas à droite : contournez l’obstacle par la droite.',
  ),
  sign(
    'tout-droit',
    'Allez tout droit obligatoirement',
    ['Sens unique', 'Route prioritaire'],
    'Au prochain carrefour, vous ne pouvez ni tourner à gauche ni à droite.',
  ),
  sign(
    'tout-droit-ou-gauche',
    'Allez tout droit ou à gauche',
    ['Interdit d’aller à gauche', 'Deux voies réservées'],
    'Au carrefour, vous pouvez aller tout droit ou à gauche, pas à droite.',
  ),
  sign(
    'piste-cyclable',
    'Voie réservée aux vélos',
    ['Interdit aux vélos', 'Location de vélos'],
    'Le rond bleu avec un vélo : cette voie est pour les vélos. Les voitures n’y roulent pas.',
  ),
  sign(
    'vitesse-minimale',
    'Roulez au moins à 30 km/h',
    ['Pas plus de 30 km/h', 'Fin de la zone 30'],
    'Rond bleu : c’est une vitesse minimale. Rond rouge : c’est une vitesse maximale.',
  ),
  sign(
    'allumez-feux',
    'Allumez vos phares',
    ['Feux tricolores en panne', 'Éteignez vos phares'],
    'Souvent avant un tunnel : allumez vos feux pour voir et être vu.',
  ),
  sign(
    'fin-vitesse-minimale',
    'Fin de la vitesse minimale de 30 km/h',
    ['Pas plus de 30 km/h', 'Interdit de rouler à 30'],
    'La barre rouge sur le rond bleu : l’obligation s’arrête ici.',
  ),
];

const INDICATION_SIGNS: readonly QuizQuestion[] = [
  sign(
    'passage-pietons',
    'Passage pour piétons ici',
    ['Interdit aux piétons', 'Arrêt de bus'],
    'Ici, les piétons traversent. Laissez-les passer.',
  ),
  sign(
    'parking',
    'Parking',
    ['Police', 'Interdit de se garer'],
    'Le P blanc sur fond bleu : vous pouvez vous garer ici.',
  ),
  sign(
    'parking-payant',
    'Parking payant',
    ['Parking gratuit', 'Péage'],
    'Le petit ticket à côté du P : il faut payer pour se garer.',
  ),
  sign(
    'vitesse-conseillee',
    'Vitesse conseillée : 70 km/h',
    ['Vitesse obligatoire : 70 km/h', 'Route numéro 70'],
    'Le carré bleu donne un conseil, pas une obligation.',
  ),
  sign(
    'taxis',
    'Station de taxis',
    ['Taxis interdits', 'Garage pour taxis'],
    'Ici, les taxis attendent les clients. Ne vous y garez pas.',
  ),
  sign(
    'arret-bus',
    'Arrêt de bus',
    ['Interdit aux bus', 'Gare routière'],
    'Les bus s’arrêtent ici. Ne vous y garez pas.',
  ),
  sign(
    'sens-unique',
    'Route à sens unique',
    ['Allez tout droit obligatoirement', 'Route prioritaire'],
    'Tout le monde roule dans le même sens. Personne ne vient en face.',
  ),
  sign(
    'impasse',
    'Impasse : la route n’a pas de sortie',
    ['Carrefour en T', 'Route fermée pour travaux'],
    'Le bout de la route est fermé. Il faudra faire demi-tour.',
  ),
  sign(
    'priorite-sens-inverse',
    'Vous passez avant ceux qui viennent en face',
    ['Laissez passer ceux d’en face', 'Sens interdit'],
    'Au passage étroit, la flèche blanche, c’est vous : vous passez en premier.',
  ),
  sign('tunnel', 'Entrée d’un tunnel', ['Garage', 'Pont'], 'Un tunnel commence. Allumez vos feux.'),
  sign(
    'autoroute',
    'Début de l’autoroute',
    ['Fin de l’autoroute', 'Pont'],
    'Sur l’autoroute, pas de piétons, pas de demi-tour et pas d’arrêt sur la route.',
  ),
  sign(
    'fin-autoroute',
    'Fin de l’autoroute',
    ['Début de l’autoroute', 'Autoroute fermée'],
    'Les règles de l’autoroute s’arrêtent. Ralentissez.',
  ),
];

const RULES: readonly QuizQuestion[] = [
  rule(
    'stop',
    { illustration: 'stop' },
    'Vous voyez le panneau STOP. Que faites-vous ?',
    'Je m’arrête complètement, puis je repars si c’est libre',
    ['Je ralentis et je passe', 'Je klaxonne et je passe'],
    'STOP veut dire arrêt complet, même si personne ne vient.',
  ),
  rule(
    'orange-light',
    { illustration: 'trafficLight' },
    'Le feu passe à l’orange. Vous…',
    'Vous arrêtez, si vous pouvez le faire sans danger',
    ['Accélérez pour passer avant le rouge'],
    'L’orange veut dire : arrêtez-vous. On ne passe que si freiner serait dangereux.',
  ),
  rule(
    'red-light',
    { illustration: 'trafficLight' },
    'Le feu est rouge mais personne ne vient. Vous…',
    'Attendez le vert',
    ['Passez doucement', 'Passez en klaxonnant'],
    'Rouge, c’est arrêt, même la nuit et même si la route est vide.',
  ),
  rule(
    'seat-belt',
    { illustration: 'seatBelt' },
    'Qui doit mettre la ceinture ?',
    'Tout le monde dans la voiture',
    ['Seulement le conducteur', 'Le conducteur et le passager de devant'],
    'Devant comme derrière, tout le monde s’attache.',
  ),
  rule(
    'seat-belt-town',
    { illustration: 'seatBelt' },
    'En ville, pour un petit trajet, la ceinture est…',
    'Obligatoire aussi',
    ['Pas utile', 'Seulement la nuit'],
    'Beaucoup d’accidents arrivent près de chez soi. La ceinture, c’est à chaque trajet.',
  ),
  rule(
    'phone',
    { illustration: 'phone' },
    'Pouvez-vous téléphoner en conduisant, téléphone à la main ?',
    'Non, jamais',
    ['Oui, si c’est court'],
    'Téléphone en main au volant : c’est interdit et dangereux.',
  ),
  rule(
    'phone-message',
    { illustration: 'phone' },
    'Un message WhatsApp arrive pendant que vous roulez. Vous…',
    'Le lisez une fois garé',
    ['Le lisez vite au feu rouge', 'Répondez en tenant le volant'],
    'Lire un message, c’est quitter la route des yeux plusieurs secondes.',
  ),
  rule(
    'alcohol',
    { illustration: 'alcohol' },
    'Vous avez bu de l’alcool à une fête. Vous…',
    'Ne conduisez pas et rentrez autrement',
    ['Conduisez doucement', 'Buvez un café et partez'],
    'L’alcool ralentit les réflexes. Le café ne change rien : laissez le volant à quelqu’un d’autre.',
  ),
  rule(
    'alcohol-coffee',
    { illustration: 'alcohol' },
    'Après de l’alcool, qu’est-ce qui fait vraiment baisser l’alcool dans le sang ?',
    'Seulement le temps',
    ['Un café bien fort', 'Manger beaucoup'],
    'Rien ne va plus vite que le temps. Attendez plusieurs heures avant de conduire.',
  ),
  rule(
    'speed-town',
    { sign: 'limite-50' },
    'En ville, quand aucun panneau n’indique la vitesse, vous roulez au plus à…',
    '50 km/h',
    ['80 km/h', '100 km/h'],
    'En ville, c’est 50 km/h, sauf si un panneau dit autre chose.',
  ),
  rule(
    'speed-rain',
    { sign: 'glissante' },
    'Il pleut fort. Vous…',
    'Ralentissez et laissez plus d’espace devant',
    ['Gardez la même vitesse', 'Allumez les feux de détresse et accélérez'],
    'Sur route mouillée, la voiture met plus de temps à s’arrêter.',
  ),
  rule(
    'rain-first',
    { sign: 'glissante' },
    'Quand la route est-elle la plus glissante ?',
    'Au début de la pluie',
    ['Après une heure de pluie', 'Quand il fait très chaud'],
    'Les premières gouttes mélangent l’eau à l’huile et à la poussière : ça glisse beaucoup.',
  ),
  rule(
    'flood',
    { illustration: 'car' },
    'La route est inondée et vous ne voyez pas le fond. Vous…',
    'Ne passez pas et faites demi-tour',
    ['Passez vite pour ne pas caler', 'Suivez la voiture de devant'],
    'Quelques dizaines de centimètres d’eau peuvent emporter une voiture.',
  ),
  rule(
    'night-lights',
    { sign: 'allumez-feux' },
    'La nuit, une voiture arrive en face. Vous…',
    'Passez en feux de croisement (codes)',
    ['Gardez les pleins phares', 'Éteignez vos phares'],
    'Les pleins phares éblouissent celui d’en face. Passez en codes.',
  ),
  rule(
    'night-dazzled',
    { illustration: 'car' },
    'Vous êtes ébloui par les phares d’en face. Vous…',
    'Ralentissez et regardez le bord droit de la route',
    ['Faites des appels de phares', 'Accélérez pour passer vite'],
    'Regarder à droite aide les yeux et ralentir laisse le temps de réagir.',
  ),
  rule(
    'tired',
    { illustration: 'tired' },
    'Vous avez sommeil en conduisant. Vous…',
    'Vous arrêtez dans un endroit sûr et faites une pause',
    ['Ouvrez la fenêtre et continuez', 'Mettez la musique fort'],
    'Seul le repos enlève le sommeil. Une pause de 20 minutes peut sauver une vie.',
  ),
  rule(
    'long-trip',
    { illustration: 'tired' },
    'Sur un long trajet, quand faire une pause ?',
    'Environ toutes les 2 heures',
    ['Seulement à l’arrivée', 'Toutes les 6 heures'],
    'Une pause toutes les 2 heures garde le conducteur attentif.',
  ),
  rule(
    'child-front',
    { illustration: 'seatBelt' },
    'Où mettre un petit enfant dans la voiture ?',
    'À l’arrière, attaché dans un siège adapté',
    ['Sur les genoux devant', 'Devant, sans ceinture'],
    'Un enfant sur les genoux n’est pas protégé en cas de choc.',
  ),
  rule(
    'child-car',
    { illustration: 'seatBelt' },
    'Pouvez-vous laisser un enfant seul dans la voiture garée au soleil ?',
    'Non, jamais, même quelques minutes',
    ['Oui, avec les fenêtres un peu ouvertes', 'Oui, si c’est court'],
    'Au soleil, la voiture chauffe très vite. C’est très dangereux pour un enfant.',
  ),
  rule(
    'pedestrian-crossing',
    { sign: 'passage-pietons' },
    'Un piéton attend au passage pour piétons. Vous…',
    'Vous arrêtez pour le laisser traverser',
    ['Klaxonnez pour qu’il attende', 'Accélérez pour passer avant lui'],
    'Au passage pour piétons, le piéton passe en premier.',
  ),
  rule(
    'pedestrian-ball',
    { sign: 'enfants' },
    'Un ballon roule sur la route. Vous…',
    'Ralentissez : un enfant peut courir derrière',
    ['Roulez dessus', 'Klaxonnez et continuez'],
    'Un ballon annonce souvent un enfant qui va traverser en courant.',
  ),
  rule(
    'bus-stop',
    { sign: 'arret-bus' },
    'Un bus ou un gbaka est arrêté et des gens descendent. Vous…',
    'Ralentissez, quelqu’un peut traverser devant',
    ['Le dépassez vite', 'Klaxonnez pour qu’ils se poussent'],
    'Les passagers qui descendent traversent souvent sans regarder.',
  ),
  rule(
    'overtake-right',
    { illustration: 'car' },
    'De quel côté dépasse-t-on une voiture ?',
    'Par la gauche',
    ['Par la droite', 'Des deux côtés'],
    'On dépasse par la gauche, après avoir regardé dans les rétroviseurs et mis le clignotant.',
  ),
  rule(
    'overtake-hill',
    { sign: 'depasser-interdit' },
    'Peut-on dépasser en haut d’une côte, sans voir la suite ?',
    'Non, c’est dangereux',
    ['Oui, en klaxonnant', 'Oui, si on va vite'],
    'On ne voit pas qui arrive en face. Attendez de voir loin devant.',
  ),
  rule(
    'overtake-line',
    { sign: 'depasser-interdit' },
    'La ligne blanche au milieu est continue. Pouvez-vous la franchir pour dépasser ?',
    'Non',
    ['Oui, si personne ne vient', 'Oui, la nuit'],
    'Une ligne continue ne se franchit pas.',
  ),
  rule(
    'indicator',
    { illustration: 'car' },
    'Avant de tourner ou de changer de voie, vous…',
    'Mettez le clignotant',
    ['Klaxonnez', 'Faites un appel de phares'],
    'Le clignotant prévient les autres de ce que vous allez faire.',
  ),
  rule(
    'distance',
    { illustration: 'car' },
    'Pourquoi garder de l’espace avec la voiture de devant ?',
    'Pour avoir le temps de freiner',
    ['Pour économiser l’essence', 'Ça ne sert à rien'],
    'Si elle freine fort, il vous faut de la place pour vous arrêter.',
  ),
  rule(
    'roundabout',
    { sign: 'giratoire' },
    'Au rond-point, qui passe le plus souvent en premier ?',
    'Ceux qui sont déjà dans le rond-point',
    ['Ceux qui entrent', 'Les plus gros véhicules'],
    'En général, on cède le passage avant d’entrer dans le rond-point.',
  ),
  rule(
    'right-priority',
    { sign: 'cedez-droite' },
    'Carrefour sans panneau ni feu : qui passe en premier ?',
    'Celui qui vient de droite',
    ['Celui qui vient de gauche', 'Le plus rapide'],
    'Sans panneau ni feu, on laisse passer ceux qui viennent de droite.',
  ),
  rule(
    'ambulance',
    { illustration: 'ambulance' },
    'Une ambulance arrive derrière vous avec la sirène. Vous…',
    'Vous mettez sur le côté pour la laisser passer',
    ['Accélérez pour rester devant', 'Continuez sans changer'],
    'Laissez passer les secours : chaque minute compte.',
  ),
  rule(
    'police-sign',
    { sign: 'halte-police' },
    'Un agent fait la circulation au carrefour. Qui suivez-vous ?',
    'L’agent, avant les feux et les panneaux',
    ['Les feux', 'Les panneaux'],
    'Les gestes de l’agent passent avant les feux et les panneaux.',
  ),
  rule(
    'papers',
    { illustration: 'papers' },
    'Quels papiers garder dans la voiture ?',
    'Permis, carte grise et assurance',
    ['Seulement le permis', 'Aucun papier'],
    'Au contrôle, on peut vous demander le permis, la carte grise et l’assurance.',
  ),
  rule(
    'helmet',
    { illustration: 'moto' },
    'À moto, qui doit porter le casque ?',
    'Le conducteur et le passager',
    ['Seulement le conducteur', 'Personne en ville'],
    'Le casque protège la tête en cas de chute, pour tous ceux qui sont sur la moto.',
  ),
  rule(
    'moto-mirror',
    { illustration: 'moto' },
    'Avant d’ouvrir votre portière dans la rue, vous…',
    'Regardez si une moto ou un vélo arrive',
    ['Ouvrez vite', 'Klaxonnez'],
    'Une portière ouverte d’un coup fait tomber les motos et les vélos.',
  ),
  rule(
    'breakdown',
    { sign: 'danger' },
    'Votre voiture tombe en panne sur la route. Que faites-vous d’abord ?',
    'Feux de détresse, puis triangle bien en arrière',
    ['Je reste dans la voiture sans rien faire', 'Je pousse la voiture au milieu'],
    'Les feux de détresse et le triangle préviennent les autres de loin.',
  ),
  rule(
    'branches',
    { sign: 'danger' },
    'Des branches posées sur la route, ça veut dire…',
    'Un véhicule en panne ou un danger plus loin',
    ['La route est fermée pour toujours', 'Rien, on peut rouler vite'],
    'Chez nous, les branches servent souvent de triangle. Ralentissez.',
  ),
  rule(
    'tyres',
    { illustration: 'car' },
    'Avant un long voyage, que vérifier ?',
    'Les pneus, les freins, les phares et l’huile',
    ['Seulement la radio', 'Rien, si la voiture démarre'],
    'Une voiture en bon état évite beaucoup d’accidents sur la route.',
  ),
  rule(
    'horn-night',
    { sign: 'klaxon-interdit' },
    'La nuit en ville, pour prévenir quelqu’un, on utilise plutôt…',
    'Un appel de phares',
    ['Le klaxon longtemps', 'Les feux de détresse'],
    'La nuit, on évite le klaxon. Un court appel de phares suffit.',
  ),
  rule(
    'medicines',
    { illustration: 'tired' },
    'Un médicament dit « peut donner sommeil ». Vous…',
    'Évitez de conduire',
    ['Conduisez avec la fenêtre ouverte', 'Buvez un soda et partez'],
    'Certains médicaments endorment autant que l’alcool.',
  ),
  rule(
    'danger-triangle',
    { sign: 'danger' },
    'Que veut dire un panneau en triangle avec un bord rouge ?',
    'Attention, danger : soyez prudent',
    ['Interdit de passer', 'Parking autorisé'],
    'Le triangle rouge annonce un danger : virage, travaux, école…',
  ),
];

export const QUIZ_QUESTIONS: readonly QuizQuestion[] = [
  ...DANGER_SIGNS,
  ...FORBIDDEN_SIGNS,
  ...OBLIGATION_SIGNS,
  ...INDICATION_SIGNS,
  ...RULES,
];
