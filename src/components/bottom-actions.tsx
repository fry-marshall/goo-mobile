import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';

/**
 * The actions of a page, pushed to the bottom of the screen (Shallmar, 2/12): put it last in a
 * view that grows (`flexGrow: 1`) inside <Screen>.
 */
export function BottomActions({ children }: { children: ReactNode }) {
  return <View style={styles.bottom}>{children}</View>;
}

const styles = StyleSheet.create({
  bottom: { marginTop: 'auto', paddingTop: spacing.lg, gap: spacing.sm },
});
