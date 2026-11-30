import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { takeReturnTo } from '@/features/auth/auth-flow-store';
import {
  getBiometryKind,
  setBiometricsEnabled,
  type BiometryKind,
} from '@/features/auth/biometrics';
import { usePreferencesStore } from '@/features/preferences/preferences-store';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';

const TEXTS: Record<BiometryKind, { title: string; accept: string; icon: string }> = {
  fingerprint: {
    title: 'Ouvrir avec votre doigt ?',
    accept: 'Oui, utiliser mon empreinte',
    icon: '☝',
  },
  touchId: { title: 'Ouvrir avec votre doigt ?', accept: 'Oui, utiliser Touch ID', icon: '☝' },
  faceId: { title: 'Ouvrir avec votre visage ?', accept: 'Oui, utiliser Face ID', icon: '☺' },
};

export function BiometricsOfferScreen() {
  const setBiometricsOffered = usePreferencesStore((state) => state.setBiometricsOffered);
  const [kind, setKind] = useState<BiometryKind | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getBiometryKind()
      .catch(() => null)
      .then((found) => {
        if (!active) return;
        if (found) setKind(found);
        else router.replace(takeReturnTo());
      });
    return () => {
      active = false;
    };
  }, []);

  if (!kind) return <SafeAreaView style={styles.container} />;

  const texts = TEXTS[kind];

  async function answer(accepted: boolean) {
    setIsSaving(true);
    setBiometricsOffered();
    if (accepted) await setBiometricsEnabled(true).catch(() => undefined);
    router.replace(takeReturnTo());
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.body}>
        <View style={styles.badge}>
          <Text style={styles.icon}>{texts.icon}</Text>
        </View>
        <Text accessibilityRole="header" style={styles.title}>
          {texts.title}
        </Text>
        <Text style={styles.lead}>Plus rapide que le code. Votre code secret marche toujours.</Text>
      </View>
      <View style={styles.footer}>
        <Button label={texts.accept} loading={isSaving} onPress={() => void answer(true)} />
        <Button
          label="Plus tard"
          variant="link"
          disabled={isSaving}
          onPress={() => void answer(false)}
        />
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
  footer: { padding: spacing.xl, gap: spacing.sm },
});
