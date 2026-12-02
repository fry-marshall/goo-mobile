import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { QueryState } from '@/components/query-state';
import { useRenterRental } from '@/features/rentals/use-my-rentals';
import { formatPhone } from '@/lib/phone';
import { colors, fontSize, lineHeight, radii, spacing } from '@/theme';
import { Text } from '@/components/text';

export type ShowCodeScreenProps = { rentalId: string };

/** The 4-digit code, the owner's number and the exact address: only to the renter, once paid. */
export function ShowCodeScreen({ rentalId }: ShowCodeScreenProps) {
  const rental = useRenterRental(rentalId);
  const paid = rental.data?.status === 'paid' && rental.data.validation_code ? rental.data : null;
  const isHidden = rental.data !== undefined && paid === null;

  useEffect(() => {
    if (isHidden) router.dismissTo('/');
  }, [isHidden]);

  return (
    <SafeAreaView style={styles.container}>
      <QueryState query={rental} skeleton="header">
        {() =>
          paid?.validation_code ? (
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
              <BackButton />
              <Text accessibilityRole="header" style={styles.title}>
                {`Montrez ce code à ${paid.owner.display_name}`}
              </Text>
              <View style={styles.codeBox}>
                <Text
                  accessibilityLabel={paid.validation_code.split('').join(' ')}
                  style={styles.code}
                >
                  {paid.validation_code}
                </Text>
              </View>
              <Text style={styles.detail}>
                Quand vous avez les clés en main. Jamais par SMS ni WhatsApp.
              </Text>
              {paid.owner.phone ? (
                <Text style={styles.info}>
                  {`${paid.owner.display_name} · ${formatPhone(paid.owner.phone)}`}
                </Text>
              ) : null}
              {paid.pickup ? <Text style={styles.info}>{paid.pickup.address}</Text> : null}
              <Button
                label="J'ai les clés"
                onPress={() => router.replace(`/rentals/${paid.id}` as Href)}
              />
            </ScrollView>
          ) : null
        }
      </QueryState>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, gap: spacing.lg },
  title: {
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    fontWeight: '700',
    color: colors.text,
  },
  codeBox: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    borderRadius: radii.xl,
    backgroundColor: colors.primaryTint,
  },
  code: {
    fontSize: fontSize.code,
    lineHeight: lineHeight.code,
    fontWeight: '700',
    letterSpacing: spacing.md,
    color: colors.text,
  },
  detail: { fontSize: fontSize.body, lineHeight: lineHeight.body, color: colors.textSecondary },
  info: { fontSize: fontSize.body, lineHeight: lineHeight.body, color: colors.text },
});
