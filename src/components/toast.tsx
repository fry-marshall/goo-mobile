import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { create } from 'zustand';

import { colors, durations, fontSize, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

type ToastState = {
  message: string | null;
  // Bumped on every show, so the same message shown twice gets its own 2 s.
  id: number;
  show: (message: string) => void;
  hide: () => void;
};

export const useToastStore = create<ToastState>((set) => ({
  message: null,
  id: 0,
  show: (message) => set((state) => ({ message, id: state.id + 1 })),
  hide: () => set({ message: null }),
}));

export function showToast(message: string): void {
  useToastStore.getState().show(message);
}

export function Toast() {
  const message = useToastStore((state) => state.message);
  const id = useToastStore((state) => state.id);
  const hide = useToastStore((state) => state.hide);

  useEffect(() => {
    if (message === null) return;
    const timer = setTimeout(hide, durations.toast);
    return () => clearTimeout(timer);
  }, [message, id, hide]);

  if (message === null) return null;

  return (
    <View pointerEvents="none" style={styles.container}>
      <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.toast}>
        <Text style={styles.text}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: sizes.toastOffset,
    alignItems: 'center',
  },
  toast: {
    backgroundColor: colors.ink,
    borderRadius: radii.xl,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  text: { color: colors.inkInverse, fontSize: fontSize.body, fontWeight: '600' },
});
