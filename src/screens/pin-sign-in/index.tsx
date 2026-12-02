import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { AuthTokensResponseDto } from '@/api/generated/model';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { CodeBoxes } from '@/components/code-boxes';
import { NumberPad } from '@/components/number-pad';
import { useAuthFlowStore, takeReturnTo } from '@/features/auth/auth-flow-store';
import {
  getBiometryKind,
  isBiometricsEnabled,
  unlockWithBiometrics,
  type BiometryKind,
} from '@/features/auth/biometrics';
import { AUTH_ERROR_MESSAGES } from '@/features/auth/messages';
import { PIN_LENGTH } from '@/features/auth/pin-rules';
import { useRequestOtp } from '@/features/auth/use-request-otp';
import { useRefreshSession, useSignIn } from '@/features/auth/use-sign-in';
import { getErrorMessage } from '@/features/errors/messages';
import { useSessionStore, type SessionProfile } from '@/features/session/session-store';
import { colors, fontSize, lineHeight, spacing } from '@/theme';
import { Text } from '@/components/text';

export type PinSignInScreenProps = { mode: 'signIn' | 'unlock' };

const BIOMETRICS_LABELS: Record<BiometryKind, string> = {
  fingerprint: 'Utiliser mon empreinte',
  touchId: 'Utiliser Touch ID',
  faceId: 'Utiliser Face ID',
};

/**
 * The number and name to greet: typed on "Votre numéro", or the account kept on the phone.
 * A locked app can open on this screen without a typed number (the router lands on the auth
 * group): it is then an unlock of the kept account, never a silent dead end.
 */
function useAccount(requested: PinSignInScreenProps['mode']): {
  account: SessionProfile | null;
  mode: PinSignInScreenProps['mode'];
} {
  const flowPhone = useAuthFlowStore((state) => state.phone);
  const flowName = useAuthFlowStore((state) => state.displayName);
  const kept = useSessionStore((state) => state.profile);
  if (requested === 'signIn' && flowPhone) {
    return { account: { phone: flowPhone, displayName: flowName }, mode: 'signIn' };
  }
  return { account: kept, mode: kept ? 'unlock' : requested };
}

export function PinSignInScreen({ mode: requestedMode }: PinSignInScreenProps) {
  const { account, mode } = useAccount(requestedMode);
  const signInSession = useSessionStore((state) => state.signIn);
  const updateFlow = useAuthFlowStore((state) => state.update);
  const signIn = useSignIn();
  const refresh = useRefreshSession();
  const requestOtp = useRequestOtp();
  const [digits, setDigits] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [biometry, setBiometry] = useState<BiometryKind | null>(null);
  const autoStarted = useRef(false);
  const isPending = signIn.isPending || refresh.isPending || requestOtp.isPending;

  async function openGoO(tokens: AuthTokensResponseDto) {
    if (!account) return;
    await signInSession(tokens, account);
    // Unlocked, the root layout leaves this screen by itself (Stack.Protected).
    if (mode === 'signIn') router.replace(takeReturnTo());
  }

  async function openWithBiometrics() {
    if (!account) return;
    const refreshToken = await unlockWithBiometrics().catch(() => null);
    if (!refreshToken) return;
    try {
      const tokens = await refresh.mutateAsync({ data: { refresh_token: refreshToken } });
      await openGoO(tokens);
    } catch (caught) {
      setError(getErrorMessage(caught, AUTH_ERROR_MESSAGES));
    }
  }

  // Biometrics only unlock the account kept on the phone, so only when the app is locked.
  useEffect(() => {
    if (mode !== 'unlock') return;
    let active = true;
    void (async () => {
      const kind = await getBiometryKind().catch(() => null);
      if (!active || !kind) return;
      setBiometry(kind);
      const enabled = await isBiometricsEnabled().catch(() => false);
      if (!active || !enabled || autoStarted.current) return;
      autoStarted.current = true;
      await openWithBiometrics();
    })();
    return () => {
      active = false;
    };
    // Runs once when the screen opens; later attempts come from the button.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  async function submit(pin: string) {
    if (!account) {
      router.replace('/phone');
      return;
    }
    try {
      const tokens = await signIn.mutateAsync({ data: { phone: account.phone, pin } });
      await openGoO(tokens);
    } catch (caught) {
      setDigits('');
      setError(getErrorMessage(caught, AUTH_ERROR_MESSAGES));
    }
  }

  function onDigit(digit: string) {
    if (isPending || digits.length >= PIN_LENGTH) return;
    const next = `${digits}${digit}`;
    setError(null);
    setDigits(next);
    if (next.length === PIN_LENGTH) void submit(next);
  }

  async function forgotPin() {
    if (!account) return;
    setError(null);
    try {
      const otp = await requestOtp.mutateAsync({ data: { phone: account.phone } });
      updateFlow({
        phone: account.phone,
        displayName: account.displayName,
        purpose: otp.purpose,
        sentTo: otp.sent_to,
      });
      router.push('/sms-code');
    } catch (caught) {
      setError(getErrorMessage(caught, AUTH_ERROR_MESSAGES));
    }
  }

  const greeting = account?.displayName ? `Bonjour ${account.displayName}` : 'Bonjour';

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.body}>
        {mode === 'signIn' ? <BackButton /> : null}
        <Text accessibilityRole="header" style={styles.title}>
          {greeting}
        </Text>
        <Text style={styles.lead}>Entrez votre code secret pour ouvrir GoO.</Text>
        <CodeBoxes
          value={digits}
          length={PIN_LENGTH}
          secure
          state={error ? 'error' : 'idle'}
          shake={!!error}
        />
        {signIn.isPending || refresh.isPending ? (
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
        <View style={styles.links}>
          {biometry ? (
            <Button
              label={BIOMETRICS_LABELS[biometry]}
              variant="link"
              disabled={isPending}
              onPress={() => void openWithBiometrics()}
            />
          ) : null}
          <Button
            label="Code oublié ?"
            variant="link"
            loading={requestOtp.isPending}
            needsNetwork
            onPress={() => void forgotPin()}
          />
        </View>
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
  links: { alignItems: 'center' },
  checking: { alignSelf: 'center' },
  footer: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg },
});
