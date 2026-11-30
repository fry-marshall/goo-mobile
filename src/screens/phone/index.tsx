import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { NumberPad } from '@/components/number-pad';
import { useAuthFlowStore } from '@/features/auth/auth-flow-store';
import { AUTH_ERROR_MESSAGES } from '@/features/auth/messages';
import { usePhoneStatus } from '@/features/auth/use-phone-status';
import { useRequestOtp } from '@/features/auth/use-request-otp';
import { getErrorMessage } from '@/features/errors/messages';
import { COUNTRIES, isCompleteNumber, toE164, type CountryCode } from '@/lib/phone';
import { CountryPicker } from '@/screens/phone/country-picker';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';

export type PhoneScreenProps = { returnTo?: string };

/** "07 07 12 3· ··": the digits typed so far, in the shape of a full number. */
function displayDigits(country: CountryCode, digits: string): string {
  const length = COUNTRIES.find((item) => item.code === country)?.digits ?? digits.length;
  const padded = digits.padEnd(length, '·');
  return country === 'FR'
    ? `${padded.slice(0, 1)} ${padded.slice(1).replace(/(.{2})(?=.)/g, '$1 ')}`
    : padded.replace(/(.{2})(?=.)/g, '$1 ');
}

export function PhoneScreen({ returnTo }: PhoneScreenProps) {
  const country = useAuthFlowStore((state) => state.country);
  const updateFlow = useAuthFlowStore((state) => state.update);
  const [digits, setDigits] = useState('');
  const phoneStatus = usePhoneStatus();
  const requestOtp = useRequestOtp();
  const isPending = phoneStatus.isPending || requestOtp.isPending;
  const error = phoneStatus.error ?? requestOtp.error;

  useEffect(() => {
    updateFlow({ returnTo: returnTo ?? null });
  }, [returnTo, updateFlow]);

  const maxDigits = COUNTRIES.find((item) => item.code === country)?.digits ?? 0;

  async function submit(phone: string) {
    try {
      const status = await phoneStatus.mutateAsync({ data: { phone } });
      if (status.exists) {
        updateFlow({ phone, displayName: status.display_name });
        router.push('/pin');
        return;
      }
      const otp = await requestOtp.mutateAsync({ data: { phone } });
      updateFlow({ phone, displayName: null, purpose: otp.purpose, sentTo: otp.sent_to });
      router.push('/sms-code');
    } catch {
      // The error stays on the screen; the number can be fixed and sent again.
    }
  }

  function onDigit(digit: string) {
    if (isPending || digits.length >= maxDigits) return;
    const next = `${digits}${digit}`;
    setDigits(next);
    phoneStatus.reset();
    requestOtp.reset();
    if (isCompleteNumber(country, next)) void submit(toE164(country, next));
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.body}>
        <BackButton />
        <Text accessibilityRole="header" style={styles.title}>
          Votre numéro
        </Text>
        <Text style={styles.lead}>Pour vous connecter ou créer votre compte.</Text>
        <View style={styles.field}>
          <CountryPicker
            country={country}
            onChange={(next) => {
              updateFlow({ country: next });
              setDigits('');
              phoneStatus.reset();
              requestOtp.reset();
            }}
          />
          <View style={styles.separator} />
          <Text style={styles.number}>{displayDigits(country, digits)}</Text>
        </View>
        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {getErrorMessage(error, AUTH_ERROR_MESSAGES)}
          </Text>
        ) : null}
      </View>
      <View style={styles.footer}>
        <NumberPad
          disabled={isPending}
          onDigit={onDigit}
          onDelete={() => {
            setDigits((current) => current.slice(0, -1));
            phoneStatus.reset();
            requestOtp.reset();
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  body: { flex: 1, padding: spacing.xl, gap: spacing.lg },
  title: {
    fontSize: fontSize.heading,
    lineHeight: lineHeight.heading,
    fontWeight: '700',
    color: colors.text,
  },
  lead: { fontSize: fontSize.body, lineHeight: lineHeight.body, color: colors.textSecondary },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    minHeight: sizes.button + spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  separator: { width: 1.5, height: spacing.xxl, backgroundColor: colors.border },
  number: { flex: 1, fontSize: fontSize.title, fontWeight: '700', color: colors.text },
  error: { fontSize: fontSize.body, color: colors.danger, fontWeight: '600' },
  footer: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg },
});
