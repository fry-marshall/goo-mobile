import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { colors, fontSize } from '@/theme';

const ICONS = {
  bell: require('@/assets/icons/bell.svg'),
  card: require('@/assets/icons/card.svg'),
} as const;

export type NudgeProps = {
  /** « bell » for requests to answer, « card » for a rental to pay. */
  icon: keyof typeof ICONS;
  /** The red number on the round. */
  count: number;
  title: string;
  text: string;
  actionLabel: string;
  onAction: () => void;
  onLater: () => void;
};

// Prototype « .nudge »: red badge, orange round, white card from the bottom.
const BADGE = '#E00000';
const DELAY_MS = 600;

function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduce(enabled);
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);
  return reduce;
}

/**
 * The in-app notification of the prototype: the screen darkens, a card pops from the bottom,
 * its bell rings and the red count appears; then the pulsing button and « Plus tard ».
 */
export function Nudge({ icon, count, title, text, actionLabel, onAction, onLater }: NudgeProps) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const [fade] = useState(() => new Animated.Value(0));
  const [pop] = useState(() => new Animated.Value(0));
  const [badge] = useState(() => new Animated.Value(0));
  const [ring] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduceMotion) {
      [fade, pop, badge].forEach((value) => value.setValue(1));
      return;
    }
    const swing = (to: number) =>
      Animated.timing(ring, {
        toValue: to,
        duration: 165,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      });
    const animation = Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 300,
        delay: DELAY_MS,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(pop, {
        toValue: 1,
        duration: 600,
        delay: DELAY_MS,
        easing: Easing.bezier(0.2, 1.5, 0.4, 1),
        useNativeDriver: true,
      }),
      Animated.timing(badge, {
        toValue: 1,
        duration: 500,
        delay: 1000,
        easing: Easing.bezier(0.2, 1.8, 0.4, 1),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(1200),
        Animated.sequence(
          [-16, 14, -10, 8, -4, 0, -16, 14, -10, 8, -4, 0].map((angle) => swing(angle)),
        ),
      ]),
    ]);
    animation.start();
    return () => animation.stop();
  }, [reduceMotion, fade, pop, badge, ring]);

  return (
    <Animated.View style={[styles.backdrop, { opacity: fade }]}>
      {/* A tap on the dark part is « Plus tard » (screen readers use the button). */}
      <Pressable
        accessible={false}
        importantForAccessibility="no"
        style={StyleSheet.absoluteFill}
        onPress={onLater}
      />
      <Animated.View
        accessibilityViewIsModal
        style={[
          styles.card,
          { marginBottom: 22 + insets.bottom },
          {
            opacity: pop.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
            transform: [
              { translateY: pop.interpolate({ inputRange: [0, 1], outputRange: [80, 0] }) },
              { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) },
            ],
          },
        ]}
      >
        <Animated.View
          style={[
            styles.round,
            {
              transform: [
                {
                  rotate: ring.interpolate({
                    inputRange: [-16, 16],
                    outputRange: ['-16deg', '16deg'],
                  }),
                },
              ],
            },
          ]}
        >
          <Image source={ICONS[icon]} style={styles.icon} contentFit="contain" accessible={false} />
          <Animated.View style={[styles.badge, { transform: [{ scale: badge }] }]}>
            <Text style={styles.badgeText}>{String(count)}</Text>
          </Animated.View>
        </Animated.View>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        <Text style={styles.text}>{text}</Text>
        <View style={styles.action}>
          <Button label={actionLabel} pulse onPress={onAction} />
        </View>
        <Pressable accessibilityRole="button" onPress={onLater} style={styles.later}>
          <Text style={styles.laterText}>Plus tard</Text>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(20, 17, 13, 0.45)',
  },
  // Prototype: margin 0 12 22, radius 28, padding 26 20 14, centred, 8 between.
  card: {
    marginHorizontal: 12,
    paddingTop: 26,
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderRadius: 28,
    backgroundColor: colors.surface,
    alignItems: 'center',
    gap: 8,
  },
  round: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginBottom: 6,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { width: 40, height: 40 },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 30,
    height: 30,
    paddingHorizontal: 6,
    borderRadius: 15,
    borderWidth: 3,
    borderColor: colors.surface,
    backgroundColor: BADGE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: fontSize.body, fontWeight: '700', color: colors.inkInverse },
  title: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  text: { fontSize: fontSize.body, color: colors.textMuted, textAlign: 'center', marginBottom: 8 },
  action: { alignSelf: 'stretch' },
  later: { height: 46, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  laterText: { fontSize: fontSize.body, fontWeight: '600', color: colors.textMuted },
});
