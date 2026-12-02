import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { CodeBoxes } from '@/components/code-boxes';
import { NumberPad } from '@/components/number-pad';
import { showToast } from '@/components/toast';
import { ACCOUNT_ERROR_MESSAGES } from '@/features/account/messages';
import { useChangePin } from '@/features/account/use-change-pin';
import { DIFFERENT_PINS_MESSAGE, EASY_PIN_MESSAGE } from '@/features/auth/messages';
import { PIN_LENGTH, isEasyPin } from '@/features/auth/pin-rules';
import { getErrorMessage } from '@/features/errors/messages';
import { colors, fontSize, lineHeight, spacing } from '@/theme';
import { Text } from '@/components/text';

type Step = 'current' | 'new' | 'again';

const TEXTS: Record<Step, { title: string; lead: string }> = {
  current: {
    title: 'Votre code actuel',
    lead: "Entrez le code que vous utilisez aujourd'hui.",
  },
  new: {
    title: 'Votre nouveau code',
    lead: '4 chiffres, faciles à retenir pour vous.',
  },
  again: {
    title: 'Retapez votre nouveau code',
    lead: "Pour être sûr que c'est le bon.",
  },
};

export function ChangePinScreen() {
  const changePin = useChangePin();
  const [step, setStep] = useState<Step>('current');
  const [digits, setDigits] = useState('');
  const [error, setError] = useState<string | null>(null);
  // The codes live only in memory until the API answers; they are never stored.
  const currentPin = useRef('');
  const newPin = useRef('');

  function startAgain(from: Step, message: string) {
    if (from === 'current') currentPin.current = '';
    newPin.current = '';
    setStep(from);
    setDigits('');
    setError(message);
  }

  function submit(confirmed: string) {
    changePin.mutate(
      { data: { current_pin: currentPin.current, new_pin: confirmed } },
      {
        onSuccess: () => {
          currentPin.current = '';
          newPin.current = '';
          showToast('Votre code secret est changé');
          if (router.canGoBack()) router.back();
          else router.replace('/account');
        },
        onError: (caught) => {
          startAgain('current', getErrorMessage(caught, ACCOUNT_ERROR_MESSAGES));
        },
      },
    );
  }

  function onDigit(digit: string) {
    if (changePin.isPending || digits.length >= PIN_LENGTH) return;
    const next = `${digits}${digit}`;
    setError(null);
    if (next.length < PIN_LENGTH) {
      setDigits(next);
      return;
    }
    if (step === 'current') {
      currentPin.current = next;
      setDigits('');
      setStep('new');
      return;
    }
    if (step === 'new') {
      if (isEasyPin(next)) {
        startAgain('new', EASY_PIN_MESSAGE);
        return;
      }
      newPin.current = next;
      setDigits('');
      setStep('again');
      return;
    }
    if (next !== newPin.current) {
      startAgain('new', DIFFERENT_PINS_MESSAGE);
      return;
    }
    setDigits(next);
    submit(next);
  }

  const { title, lead } = TEXTS[step];

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.body}>
        <BackButton />
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        <Text style={styles.lead}>{lead}</Text>
        <CodeBoxes
          value={digits}
          length={PIN_LENGTH}
          secure
          state={error ? 'error' : 'idle'}
          shake={!!error}
        />
        {changePin.isPending ? (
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
          disabled={changePin.isPending}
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
