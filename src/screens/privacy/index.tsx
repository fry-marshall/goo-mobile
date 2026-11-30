import * as WebBrowser from 'expo-web-browser';
import { StyleSheet, Text, View } from 'react-native';

import { BackButton } from '@/components/back-button';
import { ListRow } from '@/components/list-row';
import { Screen } from '@/components/screen';
import { colors, fontSize, lineHeight, radii, spacing } from '@/theme';

// Texts to be validated by Shallmar before publication (law n° 2013-450).
const POINTS = [
  {
    title: 'Ce que nous gardons',
    detail: "Votre numéro, votre prénom, vos locations, et votre position quand l'app est ouverte.",
  },
  {
    title: 'Pourquoi',
    detail:
      'Pour vous mettre en lien avec les propriétaires, vous envoyer les codes et les notifications, et montrer les voitures près de vous.',
  },
  {
    title: 'Ce que nous ne faisons jamais',
    detail: 'Vendre vos données, ou les donner pour de la publicité.',
  },
  {
    title: 'Vos droits',
    detail: 'Voir, corriger ou supprimer vos données à tout moment. Écrivez-nous sur WhatsApp.',
  },
];

// Public pages, set per EAS environment.
const PRIVACY_POLICY_URL = process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL ?? '';
const TERMS_URL = process.env.EXPO_PUBLIC_TERMS_URL ?? '';

function open(url: string) {
  return () => {
    if (url) void WebBrowser.openBrowserAsync(url);
  };
}

export function PrivacyScreen() {
  return (
    <Screen>
      <BackButton />
      <Text accessibilityRole="header" style={styles.title}>
        Vos données et votre vie privée
      </Text>
      <Text style={styles.lead}>L&apos;essentiel en 4 points.</Text>
      {POINTS.map((point) => (
        <View key={point.title} style={styles.card}>
          <Text style={styles.pointTitle}>{point.title}</Text>
          <Text style={styles.pointDetail}>{point.detail}</Text>
        </View>
      ))}
      <View style={styles.links}>
        <ListRow title="Lire la politique complète" onPress={open(PRIVACY_POLICY_URL)} />
        <ListRow title="Conditions d'utilisation" onPress={open(TERMS_URL)} />
      </View>
      <Text style={styles.law}>
        Selon la loi n° 2013-450 sur les données personnelles en Côte d&apos;Ivoire (ARTCI).
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: fontSize.heading,
    lineHeight: lineHeight.heading,
    fontWeight: '700',
    color: colors.text,
  },
  lead: { fontSize: fontSize.body, lineHeight: lineHeight.body, color: colors.textSecondary },
  card: {
    gap: spacing.xs,
    padding: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surface,
  },
  pointTitle: { fontSize: fontSize.body, fontWeight: '700', color: colors.text },
  pointDetail: {
    fontSize: fontSize.small,
    lineHeight: lineHeight.small,
    color: colors.textSecondary,
  },
  links: {
    paddingHorizontal: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surface,
  },
  law: {
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
