import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@/theme';
import { Text } from '@/components/text';

export type InAppNotification = { title: string; body: string; href: string | null };

export type InAppBannerProps = {
  notification: InAppNotification | null;
  onPress: (href: string) => void;
  onDismiss: () => void;
};

const VISIBLE_MS = 5000;
// Prototype « .toast »: grey text under the white title.
const BODY_COLOR = '#D9D4CC';

/**
 * A notification received while the app is open, as the prototype's « .toast »: a dark card that
 * slides down from the top, the orange GoO square on the left, the title then the text.
 */
export function InAppBanner({ notification, onPress, onDismiss }: InAppBannerProps) {
  const [slide] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(onDismiss, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [notification, onDismiss]);

  useEffect(() => {
    if (!notification) return;
    let cancelled = false;
    slide.setValue(0);
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) return;
      if (reduce) slide.setValue(1);
      else
        Animated.timing(slide, {
          toValue: 1,
          duration: 350,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }).start();
    });
    return () => {
      cancelled = true;
    };
  }, [notification, slide]);

  if (!notification) return null;
  const { title, body, href } = notification;
  const translateY = slide.interpolate({ inputRange: [0, 1], outputRange: [-160, 0] });

  return (
    <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.container}>
      <Animated.View style={{ transform: [{ translateY }] }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={body ? `${title}. ${body}` : title}
          accessibilityLiveRegion="polite"
          onPress={() => (href ? onPress(href) : onDismiss())}
          style={({ pressed }) => [styles.banner, pressed && styles.pressed]}
        >
          <View style={styles.logo}>
            <Text style={styles.logoText}>GoO</Text>
          </View>
          <View style={styles.texts}>
            {title ? <Text style={styles.title}>{title}</Text> : null}
            {body ? <Text style={styles.body}>{body}</Text> : null}
          </View>
        </Pressable>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 12 },
  banner: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 22,
    backgroundColor: colors.ink,
    shadowColor: '#000000',
    shadowOpacity: 0.25,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  pressed: { opacity: 0.85 },
  logo: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  logoText: { fontSize: 15, fontWeight: '700', color: colors.ink },
  texts: { flex: 1, gap: 2 },
  title: { fontSize: 16, lineHeight: 21, fontWeight: '700', color: colors.inkInverse },
  body: { fontSize: 15, lineHeight: 20, color: BODY_COLOR },
});
