import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { colors, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

export type DialogProps = {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  /** The action is sent: the confirm button shows a loader and the sheet stays. */
  confirmLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/**
 * A confirmation before an action (prototype « .sheet »): it rises from the bottom, centred title
 * and text, the action button, then a plain « Annuler ». Touching the dark part cancels.
 */
export function Dialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive = false,
  confirmLoading = false,
  onConfirm,
  onCancel,
}: DialogProps) {
  const insets = useSafeAreaInsets();
  if (!visible) return null;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onCancel}>
      <View style={styles.root}>
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          style={styles.backdrop}
          onPress={confirmLoading ? undefined : onCancel}
        />
        {/* accessible: without it the alert role is not exposed and the dialog is not announced. */}
        <View
          accessible
          accessibilityRole="alert"
          accessibilityViewIsModal
          style={[styles.sheet, { paddingBottom: spacing.xxl + insets.bottom }]}
        >
          <View style={styles.grab} />
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          {message ? <Text style={styles.message}>{message}</Text> : null}
          <Button
            label={confirmLabel}
            variant={destructive ? 'danger' : 'primary'}
            loading={confirmLoading}
            onPress={onConfirm}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={cancelLabel}
            accessibilityState={{ disabled: confirmLoading }}
            disabled={confirmLoading}
            onPress={onCancel}
            style={({ pressed }) => [styles.cancel, pressed ? styles.pressed : null]}
          >
            <Text style={styles.cancelText}>{cancelLabel}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlay },
  sheet: {
    gap: spacing.md,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.xl,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    backgroundColor: colors.surface,
  },
  grab: {
    alignSelf: 'center',
    width: sizes.touchTarget,
    height: 5,
    borderRadius: radii.pill,
    backgroundColor: colors.border,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  message: {
    fontSize: 15,
    lineHeight: 20,
    color: colors.textMuted,
    textAlign: 'center',
  },
  cancel: { minHeight: sizes.touchTarget, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  cancelText: { fontSize: 16, fontWeight: '600', color: colors.text },
});
