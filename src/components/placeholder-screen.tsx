import { Link, type Href } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSessionStore } from '@/features/session/session-store';
import { colors, fontSize, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

// Skeleton only (MOB-2): each screen renders this until its spec section is built.
export type PlaceholderLink = { label: string; href: Href };

export type PlaceholderScreenProps = {
  title: string;
  detail?: string;
  links?: readonly PlaceholderLink[];
  signedInLinks?: readonly PlaceholderLink[];
  signedOutLinks?: readonly PlaceholderLink[];
};

export function PlaceholderScreen({
  title,
  detail,
  links = [],
  signedInLinks = [],
  signedOutLinks = [],
}: PlaceholderScreenProps) {
  const isSignedIn = useSessionStore((state) => state.status === 'signedIn');
  const visible = [...links, ...(isSignedIn ? signedInLinks : signedOutLinks)];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
        {visible.map((link) => (
          <Link key={`${link.label}-${String(link.href)}`} href={link.href} style={styles.link}>
            {link.label}
          </Link>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, gap: spacing.md },
  title: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  detail: { fontSize: fontSize.small, color: colors.textMuted },
  link: {
    minHeight: sizes.touchTarget,
    paddingVertical: spacing.md,
    fontSize: fontSize.bodyLarge,
    color: colors.link,
    fontWeight: '600',
  },
});
