import { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, fontSize, lineHeight, radii, spacing } from '@/theme';
import { Text } from '@/components/text';

export type InAppNotification = { title: string; body: string; href: string | null };

export type InAppBannerProps = {
  notification: InAppNotification | null;
  onPress: (href: string) => void;
  onDismiss: () => void;
};

const VISIBLE_MS = 5000;

/** A push received while the app is open: a small black banner on top, no phone notification. */
export function InAppBanner({ notification, onPress, onDismiss }: InAppBannerProps) {
  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(onDismiss, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [notification, onDismiss]);

  if (!notification) return null;
  const { title, body, href } = notification;

  return (
    <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={body ? `${title}. ${body}` : title}
        accessibilityLiveRegion="polite"
        onPress={() => (href ? onPress(href) : onDismiss())}
        style={({ pressed }) => [styles.banner, pressed && styles.pressed]}
      >
        {title ? <Text style={styles.title}>{title}</Text> : null}
        {body ? <Text style={styles.body}>{body}</Text> : null}
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: spacing.md },
  banner: {
    gap: spacing.xxs,
    marginTop: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.ink,
  },
  pressed: { opacity: 0.85 },
  title: {
    color: colors.inkInverse,
    fontSize: fontSize.small,
    lineHeight: lineHeight.small,
    fontWeight: '700',
  },
  body: { color: colors.inkInverse, fontSize: fontSize.small, lineHeight: lineHeight.small },
});
