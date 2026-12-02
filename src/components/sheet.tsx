import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { colors, fontSize, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

// A sheet holds a draft: nothing is applied until onValidate (closing cancels).
export type SheetProps = {
  title: string;
  children: ReactNode;
  validateLabel?: string;
  validateDisabled?: boolean;
  onValidate?: () => void;
  onClose: () => void;
};

export function Sheet({
  title,
  children,
  validateLabel,
  validateDisabled = false,
  onValidate,
  onClose,
}: SheetProps) {
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      {/* The keyboard pushes the sheet up, so a field in it (« Où ») stays in sight. */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.root}
      >
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          style={styles.backdrop}
          onPress={onClose}
        />
        <View style={styles.sheet}>
          <View style={styles.grab} />
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>
              {title}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fermer"
              hitSlop={spacing.sm}
              onPress={onClose}
              style={styles.close}
            >
              <Text style={styles.closeIcon}>✕</Text>
            </Pressable>
          </View>
          {children}
          {validateLabel && onValidate ? (
            <Button label={validateLabel} disabled={validateDisabled} onPress={onValidate} />
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlay },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
    gap: spacing.lg,
  },
  grab: {
    alignSelf: 'center',
    width: sizes.touchTarget,
    height: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: colors.border,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { flex: 1, fontSize: fontSize.title, fontWeight: '700', color: colors.text },
  close: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.neutralSoft,
  },
  closeIcon: { fontSize: fontSize.body, color: colors.text },
});
