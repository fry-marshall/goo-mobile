import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { usePullToRefresh } from '@/components/pull-to-refresh';
import { Text } from '@/components/text';
import { colors, spacing } from '@/theme';

export type ScreenProps = {
  children: ReactNode;
  /** Stays at the bottom, above the keyboard: the main action of the screen. */
  footer?: ReactNode;
  scroll?: boolean;
  keyboardAware?: boolean;
  /** The « Retour » button on top, shown when there is a screen to go back to. Off in sheets. */
  back?: boolean;
  /** Next to the « Retour » button, as in the prototype. */
  title?: string;
  /** Grey line under the title. */
  subtitle?: string;
  /** The grey background of the prototype's lists (requests). */
  grey?: boolean;
  /** Pull down to reload the data on screen. On by default, off on forms (keyboardAware). */
  refreshable?: boolean;
};

export function Screen({
  children,
  footer,
  scroll = true,
  keyboardAware = false,
  back = true,
  title,
  subtitle,
  grey = false,
  refreshable = !keyboardAware,
}: ScreenProps) {
  const refreshControl = usePullToRefresh();
  const content = (
    <>
      {title ? (
        <View style={styles.head}>
          <View style={styles.titleRow}>
            {back ? <BackButton /> : null}
            <Text accessibilityRole="header" style={styles.title}>
              {title}
            </Text>
          </View>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      ) : back ? (
        <BackButton />
      ) : null}
      {children}
    </>
  );
  const body = scroll ? (
    <ScrollView
      refreshControl={refreshable ? refreshControl : undefined}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {content}
    </ScrollView>
  ) : (
    <View style={[styles.content, styles.fill]}>{content}</View>
  );

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.container, grey ? styles.grey : null]}>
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
  grey: { backgroundColor: colors.neutralSoft },
  fill: { flex: 1 },
  // flexGrow: a page can push its actions to the bottom (BottomActions).
  content: { flexGrow: 1, padding: spacing.xl, gap: spacing.lg },
  head: { gap: spacing.xs },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: {
    flex: 1,
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
    letterSpacing: -0.26,
    color: colors.text,
  },
  subtitle: { fontSize: 15, lineHeight: 20, color: colors.textMuted },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
    backgroundColor: colors.surface,
  },
});
