import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { CodeBoxes } from '@/components/code-boxes';
import { useAuthFlowStore } from '@/features/auth/auth-flow-store';
import { AUTH_ERROR_MESSAGES } from '@/features/auth/messages';
import { useRequestOtp } from '@/features/auth/use-request-otp';
import { useVerifyOtp } from '@/features/auth/use-verify-otp';
import { getErrorMessage } from '@/features/errors/messages';
import { formatPhone } from '@/lib/phone';
import { colors, fontSize, lineHeight, spacing } from '@/theme';
import { Text, TextInput } from '@/components/text';

const CODE_LENGTH = 4;

export function SmsCodeScreen() {
  const phone = useAuthFlowStore((state) => state.phone);
  const sentTo = useAuthFlowStore((state) => state.sentTo);
  const purpose = useAuthFlowStore((state) => state.purpose);
  const updateFlow = useAuthFlowStore((state) => state.update);
  const [code, setCode] = useState('');
  const verifyOtp = useVerifyOtp();
  const requestOtp = useRequestOtp();
  const destination = sentTo ?? phone;
  const error = verifyOtp.error ?? requestOtp.error;

  async function submit() {
    if (!phone || code.length !== CODE_LENGTH) return;
    try {
      const { otp_token } = await verifyOtp.mutateAsync({ data: { phone, code } });
      updateFlow({ otpToken: otp_token });
      router.push(purpose === 'reset_pin' ? '/choose-pin' : '/profile');
    } catch {
      setCode('');
    }
  }

  async function resend() {
    if (!phone) return;
    verifyOtp.reset();
    try {
      const otp = await requestOtp.mutateAsync({ data: { phone } });
      updateFlow({ purpose: otp.purpose, sentTo: otp.sent_to });
      setCode('');
    } catch {
      // The message stays on the screen.
    }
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
            Code reçu par SMS
          </Text>
          {destination ? (
            <Text style={styles.lead}>{`Envoyé au ${formatPhone(destination)}`}</Text>
          ) : null}
          <View style={styles.code}>
            <CodeBoxes
              value={code}
              length={CODE_LENGTH}
              state={error ? 'error' : code.length === CODE_LENGTH ? 'filled' : 'idle'}
            />
            <TextInput
              accessibilityLabel="Code reçu par SMS"
              value={code}
              onChangeText={(text) => {
                verifyOtp.reset();
                requestOtp.reset();
                setCode(text.replace(/\D/g, '').slice(0, CODE_LENGTH));
              }}
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              autoComplete="sms-otp"
              maxLength={CODE_LENGTH}
              caretHidden
              style={styles.input}
            />
          </View>
          {error ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {getErrorMessage(error, AUTH_ERROR_MESSAGES)}
            </Text>
          ) : (
            <Text style={styles.hint}>Il se remplit tout seul quand le SMS arrive.</Text>
          )}
          <Button
            label="Renvoyer le code"
            variant="link"
            loading={requestOtp.isPending}
            needsNetwork
            onPress={() => void resend()}
          />
        </View>
        <View style={styles.footer}>
          <Button
            label="Continuer"
            disabled={code.length !== CODE_LENGTH}
            loading={verifyOtp.isPending}
            needsNetwork
            onPress={() => void submit()}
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
  code: { alignSelf: 'center' },
  // The field lies over the boxes: the keyboard and the SMS autofill type into it.
  input: { ...StyleSheet.absoluteFill, color: 'transparent', opacity: 0.02 },
  hint: { fontSize: fontSize.small, color: colors.textMuted },
  error: { fontSize: fontSize.body, color: colors.danger, fontWeight: '600' },
  footer: { padding: spacing.xl },
});
