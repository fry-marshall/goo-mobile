import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import type { UserMeResponseDto } from '@/api/generated/model';
import { Button } from '@/components/button';
import { QueryState } from '@/components/query-state';
import { Skeleton } from '@/components/skeleton';
import { useMe } from '@/features/account/use-me';
import { getErrorMessage } from '@/features/errors/messages';
import { usePreferencesStore } from '@/features/preferences/preferences-store';
import { RENTAL_ERROR_MESSAGES } from '@/features/rentals/messages';
import { toCreateRentalDto, type RentalRequestDraft } from '@/features/rentals/rental-request';
import { useRequestRental } from '@/features/rentals/use-request-rental';
import { colors, fontSize, lineHeight, spacing } from '@/theme';
import { Text } from '@/components/text';

export type RequestIdentityScreenProps = { request: RentalRequestDraft };

type Document = 'identity' | 'register';

/** The document this user has not sent yet: the trade register for a company (Q16). */
function missingDocument(user: UserMeResponseDto): Document | null {
  if (user.role === 'professional') return user.rccm_status === 'missing' ? 'register' : null;
  return user.identity_status === 'missing' ? 'identity' : null;
}

const DOCUMENT_TEXT: Record<Document, { title: string; detail: string }> = {
  identity: {
    title: "Votre pièce d'identité",
    detail: "Recto et verso : carte d'identité, passeport ou permis. Seul GoO la voit.",
  },
  register: {
    title: 'Votre registre de commerce',
    detail: 'Le numéro et la photo du registre. Seul GoO le voit.',
  },
};

/**
 * Sends the rental request (no payment, D-007). At the first request without a document, the
 * document is offered once and stays optional (D-038).
 */
export function RequestIdentityScreen({ request }: RequestIdentityScreenProps) {
  const me = useMe();
  const identityOffered = usePreferencesStore((state) => state.identityOffered);
  const setIdentityOffered = usePreferencesStore((state) => state.setIdentityOffered);
  const requestRental = useRequestRental();
  const [document, setDocument] = useState<Document | null | undefined>(undefined);
  const autoSent = useRef(false);

  function send() {
    if (requestRental.isPending) return;
    requestRental.mutate(
      { data: toCreateRentalDto(request) },
      { onSuccess: () => router.dismissTo('/') },
    );
  }

  // Decided once per request: offering the document marks it offered for the next ones.
  if (document === undefined && me.data) {
    setDocument(identityOffered ? null : missingDocument(me.data));
  }

  useEffect(() => {
    if (document) setIdentityOffered();
  }, [document, setIdentityOffered]);

  useEffect(() => {
    if (document !== null || autoSent.current) return;
    autoSent.current = true;
    send();
  });

  const error = requestRental.isError
    ? getErrorMessage(requestRental.error, RENTAL_ERROR_MESSAGES)
    : null;

  return (
    <SafeAreaView style={styles.container}>
      <QueryState query={me} skeleton="header">
        {() =>
          document ? (
            <ScrollView contentContainerStyle={styles.content}>
              <BackButton />
              <Text accessibilityRole="header" style={styles.title}>
                {DOCUMENT_TEXT[document].title}
              </Text>
              <Text style={styles.detail}>{DOCUMENT_TEXT[document].detail}</Text>
              {error ? (
                <Text accessibilityRole="alert" style={styles.error}>
                  {error}
                </Text>
              ) : null}
              <View style={styles.actions}>
                <Button label="Envoyer ma demande" needsNetwork disabled onPress={send} />
                <Button
                  label="Plus tard, envoyer ma demande"
                  variant="link"
                  needsNetwork
                  loading={requestRental.isPending}
                  onPress={send}
                />
              </View>
            </ScrollView>
          ) : (
            <View style={styles.content}>
              {error ? (
                <>
                  <Text accessibilityRole="alert" style={styles.error}>
                    {error}
                  </Text>
                  <Button label="Réessayer" variant="ghost" needsNetwork onPress={send} />
                  <Button label="Retour" variant="link" onPress={() => router.back()} />
                </>
              ) : (
                <Skeleton variant="header" />
              )}
            </View>
          )
        }
      </QueryState>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, gap: spacing.lg },
  title: {
    fontSize: fontSize.heading,
    lineHeight: lineHeight.heading,
    fontWeight: '700',
    color: colors.text,
  },
  detail: { fontSize: fontSize.body, lineHeight: lineHeight.body, color: colors.textSecondary },
  error: { fontSize: fontSize.body, lineHeight: lineHeight.body, color: colors.danger },
  actions: { gap: spacing.sm },
});
