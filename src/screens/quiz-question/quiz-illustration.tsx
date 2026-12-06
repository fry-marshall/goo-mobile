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

/** The picture alone, for a lesson card or the tile of a series. */
export function QuizVisualImage({ visual, size }: { visual: QuizVisual; size: number }) {
  return (
    <Image
      accessible={false}
      source={quizImage(visual)}
      style={{ width: size, height: size }}
      contentFit="contain"
    />
  );
}

/** The sign on a beige panel, as in the prototype. */
export function QuizVisualView({ visual }: { visual: QuizVisual }) {
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.panel}>
      <Image source={quizImage(visual)} style={styles.image} contentFit="contain" />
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
});
