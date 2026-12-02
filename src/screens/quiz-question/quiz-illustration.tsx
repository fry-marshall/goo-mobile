import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import type { QuizIllustration, QuizVisual } from '@/features/quiz/questions';
import { ROAD_SIGNS } from '@/features/quiz/road-signs';
import { radii } from '@/theme';

// Drawn like road signs (assets/quiz), for the rules that no real sign shows.
const DRAWINGS: Record<QuizIllustration, number> = {
  stop: require('@/assets/quiz/stop.png'),
  trafficLight: require('@/assets/quiz/traffic-light.png'),
  seatBelt: require('@/assets/quiz/seat-belt.png'),
  phone: require('@/assets/quiz/phone.png'),
  alcohol: require('@/assets/quiz/alcohol.png'),
  car: require('@/assets/quiz/car.png'),
  moto: require('@/assets/quiz/moto.png'),
  ambulance: require('@/assets/quiz/ambulance.png'),
  papers: require('@/assets/quiz/papers.png'),
  tired: require('@/assets/quiz/tired.png'),
};

export function quizImage(visual: QuizVisual): number {
  return 'sign' in visual ? ROAD_SIGNS[visual.sign] : DRAWINGS[visual.illustration];
}

/** The sign on a beige panel, as in the prototype. */
export function QuizVisualView({ visual }: { visual: QuizVisual }) {
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.panel}>
      <Image source={quizImage(visual)} style={styles.image} contentFit="contain" />
    </View>
  );
}

/** The intro: a danger sign, STOP and a traffic light, side by side. */
export function QuizIntroSigns() {
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.trio}>
      <Image source={ROAD_SIGNS.danger} style={styles.small} contentFit="contain" />
      <Image source={DRAWINGS.stop} style={styles.big} contentFit="contain" />
      <Image source={DRAWINGS.trafficLight} style={styles.small} contentFit="contain" />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    height: 150,
    borderRadius: radii.xl,
    backgroundColor: '#F3F1EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { width: 112, height: 112 },
  trio: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  small: { width: 64, height: 64 },
  big: { width: 80, height: 80 },
});
