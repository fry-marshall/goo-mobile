import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radii, spacing } from '@/theme';

export type HomePanelProps = {
  children: ReactNode;
  /** The account round, top right of the panel. */
  avatar?: ReactNode;
  /** The status bar height: the panel runs under it, as in the prototype. */
  topInset?: number;
};

// Prototype « .head »: padding 10 px 20 px 22 px, 16 px between the blocks.
const PANEL_TOP = 10;

/**
 * The white panel on top of the home screen (prototype « .head »), edge to edge under the
 * status bar, rounded at the bottom: for the free cars as for a rental.
 */
export function HomePanel({ children, avatar, topInset = 0 }: HomePanelProps) {
  return (
    <View style={[styles.panel, { paddingTop: topInset + PANEL_TOP }]}>
      {avatar ? <View style={styles.avatarRow}>{avatar}</View> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingBottom: 22,
    backgroundColor: colors.surface,
    borderBottomLeftRadius: radii.head,
    borderBottomRightRadius: radii.head,
    boxShadow: '0px 6px 24px rgba(20, 17, 13, 0.06)',
  },
  avatarRow: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: -18 },
});
