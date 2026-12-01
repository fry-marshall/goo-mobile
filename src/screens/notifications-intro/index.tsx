import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import type { NotificationsOfferReason } from '@/features/notifications/notifications-offer-store';
import { allowNotifications } from '@/features/notifications/use-push-token';
import { usePreferencesStore } from '@/features/preferences/preferences-store';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';

const TEXT: Record<NotificationsOfferReason, { lead: string; points: readonly string[] }> = {
  rental: {
    lead: 'Activez les notifications pour savoir tout de suite quand le propriétaire vous répond.',
    points: [
      'Le propriétaire a dit oui : vous pouvez payer.',
      'Votre paiement est bien reçu.',
      'Un rappel le jour où vous prenez la voiture.',
    ],
  },
  vehicle: {
    lead: 'Un client qui demande votre voiture attend votre réponse. Sans réponse en 24 h, sa demande est annulée.',
    points: [
      'Une nouvelle demande pour votre voiture.',
      'Le client a payé : préparez les clés.',
      'Votre argent est envoyé.',
    ],
  },
};

type NotificationsIntroScreenProps = { reason: NotificationsOfferReason };

/** Explains notifications before the phone asks, like the location screen. Shown once. */
export function NotificationsIntroScreen({ reason }: NotificationsIntroScreenProps) {
  const setSeen = usePreferencesStore((state) => state.setNotificationsIntroSeen);
  const [isAsking, setIsAsking] = useState(false);
  const text = TEXT[reason];

  function close() {
    setSeen();
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  async function allow() {
    setIsAsking(true);
    // A refusal is an answer like any other: the app works without notifications.
    await allowNotifications();
    close();
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.body}>
        <View style={styles.badge}>
          <Text style={styles.icon}>🔔︎</Text>
        </View>
        <Text accessibilityRole="header" style={styles.title}>
          Soyez prévenu tout de suite
        </Text>
        <Text style={styles.lead}>{text.lead}</Text>
        <View style={styles.points}>
          {text.points.map((point) => (
            <View key={point} style={styles.point}>
              <View style={styles.dot} />
              <Text style={styles.pointText}>{point}</Text>
            </View>
          ))}
        </View>
      </View>
      <View style={styles.footer}>
        <Button label="Activer les notifications" loading={isAsking} onPress={() => void allow()} />
        <Button label="Plus tard" variant="link" disabled={isAsking} onPress={close} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  body: {
    flex: 1,
    padding: spacing.xl,
    gap: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    width: sizes.round * 2,
    height: sizes.round * 2,
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { fontSize: fontSize.amount, lineHeight: lineHeight.amount, color: colors.primaryStrong },
  title: {
    fontSize: fontSize.heading,
    lineHeight: lineHeight.heading,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  lead: {
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  points: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.sm },
  point: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  dot: {
    width: spacing.sm,
    height: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    marginTop: (lineHeight.body - spacing.sm) / 2,
  },
  footer: { padding: spacing.xl, gap: spacing.sm },
  pointText: { flex: 1, fontSize: fontSize.body, lineHeight: lineHeight.body, color: colors.text },
});
