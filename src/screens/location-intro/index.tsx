import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BadgeIcon } from '@/components/badge-icon';
import { Button } from '@/components/button';
import { useDeviceLocation } from '@/features/location/use-device-location';
import { usePreferencesStore } from '@/features/preferences/preferences-store';
import { colors, fontSize, lineHeight, spacing } from '@/theme';
import { Text } from '@/components/text';

export function LocationIntroScreen() {
  const setLocationIntroSeen = usePreferencesStore((state) => state.setLocationIntroSeen);
  const { request } = useDeviceLocation();
  const [isAsking, setIsAsking] = useState(false);

  function goHome() {
    setLocationIntroSeen();
    router.replace('/');
  }

  async function allow() {
    setIsAsking(true);
    // A refusal is an answer like any other: the home screen counts the cars of Abidjan.
    await request().catch(() => null);
    goHome();
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.body}>
        <BadgeIcon name={{ ios: 'location.fill', android: 'location_on' }} />
        <Text accessibilityRole="header" style={styles.title}>
          Voir les voitures près de chez vous
        </Text>
        <Text style={styles.lead}>
          {
            "GoO a besoin de savoir où vous êtes pour vous montrer d'abord les voitures les plus proches."
          }
        </Text>
      </View>
      <View style={styles.footer}>
        <Button label="Autoriser ma position" loading={isAsking} onPress={() => void allow()} />
        <Button label="Plus tard" variant="link" disabled={isAsking} onPress={goHome} />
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
  footer: { padding: spacing.xl, gap: spacing.sm },
});
