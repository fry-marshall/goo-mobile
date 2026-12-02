import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { colors, spacing } from '@/theme';

export type ScreenProps = {
  children: ReactNode;
  /** Stays at the bottom, above the keyboard: the main action of the screen. */
  footer?: ReactNode;
  scroll?: boolean;
  keyboardAware?: boolean;
  /** The « Retour » button on top, shown when there is a screen to go back to. Off in sheets. */
  back?: boolean;
};

export function Screen({
  children,
  footer,
  scroll = true,
  keyboardAware = false,
  back = true,
}: ScreenProps) {
  const content = (
    <>
      {back ? <BackButton /> : null}
      {children}
    </>
  );
  const body = scroll ? (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {content}
    </ScrollView>
  ) : (
    <View style={[styles.content, styles.fill]}>{content}</View>
  );

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.container}>
      <KeyboardAvoidingView
        enabled={keyboardAware}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.fill}
      >
        {body}
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  fill: { flex: 1 },
  // flexGrow: a page can push its actions to the bottom (BottomActions).
  content: { flexGrow: 1, padding: spacing.xl, gap: spacing.lg },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
    backgroundColor: colors.surface,
  },
});
