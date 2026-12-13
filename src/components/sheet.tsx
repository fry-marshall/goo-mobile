import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, View } from 'react-native';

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
  /** Shown above the title, as « ‹ Départ : … » in the prototype. */
  lead?: ReactNode;
  /** The ✕ next to the title; without it, the dimmed backdrop is the « Fermer » button. */
  showClose?: boolean;
  /** A small link next to the title, as « Tout effacer »: the header keeps its height. */
  action?: { label: string; onPress: () => void };
};

export function Sheet({
  title,
  children,
  validateLabel,
  validateDisabled = false,
  onValidate,
  onClose,
  lead,
  showClose = true,
  action,
}: SheetProps) {
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      {/* The keyboard pushes the sheet up as soon as it opens, so a field in it (« Où ») and
          what comes under it stay in sight. Android draws edge to edge: the window is no longer
          resized for the keyboard, so the sheet is lifted there too (Shallmar, 13/12). */}
      <KeyboardAvoidingView behavior="padding" testID="sheet-keyboard" style={styles.root}>
        {showClose ? (
          <Pressable
            accessible={false}
            importantForAccessibility="no"
            style={styles.backdrop}
            onPress={onClose}
          />
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fermer"
            style={styles.backdrop}
            onPress={onClose}
          />
        )}
        <View style={styles.sheet}>
          <View style={styles.grab} />
          {lead ? <View style={styles.lead}>{lead}</View> : null}
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>
              {title}
            </Text>
            {action ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={action.label}
                hitSlop={spacing.sm}
                onPress={action.onPress}
                style={styles.action}
              >
                <Text style={styles.actionText}>{action.label}</Text>
              </Pressable>
            ) : null}
            {showClose ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Fermer"
                hitSlop={spacing.sm}
                onPress={onClose}
                style={styles.close}
              >
                <Text style={styles.closeIcon}>✕</Text>
              </Pressable>
            ) : null}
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
  // Prototype: the link sits 10 px closer to the title than the other blocks.
  lead: { alignSelf: 'flex-start', marginBottom: -10 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: sizes.touchTarget,
    gap: spacing.xs,
  },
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
  action: { minHeight: sizes.touchTarget, justifyContent: 'center', paddingHorizontal: spacing.sm },
  actionText: { fontSize: fontSize.small, fontWeight: '600', color: colors.primaryStrong },
});
