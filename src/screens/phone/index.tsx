import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { useAuthFlowStore } from '@/features/auth/auth-flow-store';
import { AUTH_ERROR_MESSAGES } from '@/features/auth/messages';
import { usePhoneStatus } from '@/features/auth/use-phone-status';
import { useRequestOtp } from '@/features/auth/use-request-otp';
import { getErrorMessage } from '@/features/errors/messages';
import { COUNTRIES, isCompleteNumber, toE164, type CountryCode } from '@/lib/phone';
import { CountryPicker } from '@/screens/phone/country-picker';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';
import { Text, TextInput } from '@/components/text';

export type PhoneScreenProps = { returnTo?: string };

/** "07 07 12 34 56" / "6 12 34 56 78": the digits grouped as people read them. */
function groupDigits(country: CountryCode, digits: string): string {
  return country === 'FR' && digits.length > 0
    ? `${digits.slice(0, 1)} ${digits.slice(1).replace(/(.{2})(?=.)/g, '$1 ')}`.trim()
    : digits.replace(/(.{2})(?=.)/g, '$1 ');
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

  const isComplete = isCompleteNumber(country, digits);

  function onChangeText(text: string) {
    // Pasted or autofilled numbers may carry spaces or the country code: only the national digits stay.
    let next = text.replace(/\D/g, '');
    const dial = COUNTRIES.find((item) => item.code === country)?.dialCode.replace('+', '');
    if (dial && next.length > maxDigits && next.startsWith(dial)) next = next.slice(dial.length);
    setDigits(next.slice(0, maxDigits));
    phoneStatus.reset();
    requestOtp.reset();
  }

  function next() {
    if (isPending || !isComplete) return;
    void submit(toE164(country, digits));
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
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
            <TextInput
              accessibilityLabel="Numéro de téléphone"
              autoFocus
              keyboardType="phone-pad"
              textContentType="telephoneNumber"
              autoComplete="tel"
              placeholder={country === 'FR' ? '6 12 34 56 78' : '07 07 12 34 56'}
              placeholderTextColor={colors.textMuted}
              value={groupDigits(country, digits)}
              onChangeText={onChangeText}
              onSubmitEditing={next}
              editable={!isPending}
              style={styles.number}
            />
          </View>
          {error ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {getErrorMessage(error, AUTH_ERROR_MESSAGES)}
            </Text>
          ) : null}
        </View>
        <View style={styles.footer}>
          <Button
            label="Suivant"
            needsNetwork
            disabled={!isComplete}
            loading={isPending}
            onPress={next}
          />
        </View>
      </KeyboardAvoidingView>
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
  footer: { padding: spacing.xl },
});
