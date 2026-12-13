import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { AuthTokensResponseDto, SignupDto } from '@/api/generated/model';
import { BackButton } from '@/components/back-button';
import { CodeBoxes } from '@/components/code-boxes';
import { NumberPad } from '@/components/number-pad';
import {
  useAuthFlowStore,
  takeReturnTo,
  type SignupProfile,
} from '@/features/auth/auth-flow-store';
import { getBiometryKind } from '@/features/auth/biometrics';
import {
  AUTH_ERROR_MESSAGES,
  DIFFERENT_PINS_MESSAGE,
  EASY_PIN_MESSAGE,
} from '@/features/auth/messages';
import { PIN_LENGTH, isEasyPin } from '@/features/auth/pin-rules';
import { useResetPin } from '@/features/auth/use-reset-pin';
import { useSignUp } from '@/features/auth/use-sign-up';
import { getErrorMessage } from '@/features/errors/messages';
import { seedNewAccountRentals } from '@/features/home/use-home-rentals';
import { usePreferencesStore } from '@/features/preferences/preferences-store';
import { useSessionStore } from '@/features/session/session-store';
import { colors, fontSize, lineHeight, spacing } from '@/theme';
import { Text } from '@/components/text';

type Step = 'new' | 'again';

function signupBody(otpToken: string, profile: SignupProfile, pin: string): SignupDto {
  return profile.role === 'individual'
    ? {
        otp_token: otpToken,
        role: profile.role,
        first_name: profile.firstName,
        last_name: profile.lastName,
        pin,
      }
    : { otp_token: otpToken, role: profile.role, company_name: profile.companyName, pin };
}

export function ChoosePinScreen() {
  const signIn = useSessionStore((state) => state.signIn);
  const queryClient = useQueryClient();
  const signUp = useSignUp();
  const resetPin = useResetPin();
  const [step, setStep] = useState<Step>('new');
  const [digits, setDigits] = useState('');
  const [error, setError] = useState<string | null>(null);
  // The first code lives only in memory, for the comparison; it is never stored.
  const firstPin = useRef('');
  const isPending = signUp.isPending || resetPin.isPending;

  function startAgain(message: string) {
    firstPin.current = '';
    setStep('new');
    setDigits('');
    setError(message);
  }

  async function submit(pin: string) {
    const { phone, displayName, purpose, otpToken, profile } = useAuthFlowStore.getState();
    if (!phone || !otpToken) return;
    try {
      let tokens: AuthTokensResponseDto;
      let name = displayName;
      if (purpose === 'reset_pin') {
        tokens = await resetPin.mutateAsync({ data: { otp_token: otpToken, pin } });
      } else {
        if (!profile) return;
        const created = await signUp.mutateAsync({ data: signupBody(otpToken, profile, pin) });
        tokens = created;
        name = created.user.first_name ?? created.user.company_name ?? null;
        seedNewAccountRentals(queryClient);
      }
      await signIn(tokens, { phone, displayName: name });
      const kind = await getBiometryKind().catch(() => null);
      if (kind && !usePreferencesStore.getState().biometricsOffered) {
        router.replace('/biometrics');
      } else {
        router.replace(takeReturnTo());
      }
    } catch (caught) {
      startAgain(getErrorMessage(caught, AUTH_ERROR_MESSAGES));
    }
  }

  function onDigit(digit: string) {
    if (isPending || digits.length >= PIN_LENGTH) return;
    const next = `${digits}${digit}`;
    setError(null);
    if (next.length < PIN_LENGTH) {
      setDigits(next);
      return;
    }
    if (step === 'new') {
      if (isEasyPin(next)) {
        startAgain(EASY_PIN_MESSAGE);
        return;
      }
      firstPin.current = next;
      setDigits('');
      setStep('again');
      return;
    }
    if (next !== firstPin.current) {
      startAgain(DIFFERENT_PINS_MESSAGE);
      return;
    }
    setDigits(next);
    void submit(next);
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.body}>
        <BackButton />
        <Text accessibilityRole="header" style={styles.title}>
          {step === 'new' ? 'Choisissez votre code secret' : 'Retapez votre code secret'}
        </Text>
        <Text style={styles.lead}>
          {step === 'new'
            ? '4 chiffres, faciles à retenir pour vous. Il servira à ouvrir GoO, comme pour votre banque.'
            : "Pour être sûr que c'est le bon."}
        </Text>
        <CodeBoxes
          value={digits}
          length={PIN_LENGTH}
          secure
          state={error ? 'error' : 'idle'}
          shake={!!error}
        />
        {isPending ? (
          <ActivityIndicator
            accessibilityLabel="Vérification…"
            color={colors.link}
            style={styles.checking}
          />
        ) : null}
        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}
      </View>
      <View style={styles.footer}>
        <NumberPad
          disabled={isPending}
          onDigit={onDigit}
          onDelete={() => {
            setError(null);
            setDigits((current) => current.slice(0, -1));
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
  error: { fontSize: fontSize.body, color: colors.danger, fontWeight: '600', textAlign: 'center' },
  checking: { alignSelf: 'center' },
  footer: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg },
});
