import { StyleSheet, View } from 'react-native';

import type { UserMeResponseDtoRole } from '@/api/generated/model';
import { Button } from '@/components/button';
import { colors, fontSize, lineHeight, radii, spacing } from '@/theme';
import { Text } from '@/components/text';

export type IdentityReminderProps = { role: UserMeResponseDtoRole; onAdd: () => void };

const TEXTS: Record<UserMeResponseDtoRole, { title: string; detail: string }> = {
  individual: {
    title: "Ajoutez votre pièce d'identité",
    detail: 'Facultatif. Les propriétaires disent oui plus vite quand GoO a vérifié votre compte.',
  },
  professional: {
    title: 'Ajoutez votre registre de commerce',
    detail:
      'Facultatif. Vos clients vous font plus confiance quand GoO a vérifié votre entreprise.',
  },
};

/** The orange card on top of the account while the ID (or trade register) is not sent (D-038). */
export function IdentityReminder({ role, onAdd }: IdentityReminderProps) {
  const { title, detail } = TEXTS[role];
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.detail}>{detail}</Text>
      <Button label="Ajouter maintenant" onPress={onAdd} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primaryTint,
  },
  title: {
    fontSize: fontSize.bodyLarge,
    lineHeight: lineHeight.bodyLarge,
    fontWeight: '700',
    color: colors.text,
  },
  detail: { fontSize: fontSize.small, lineHeight: lineHeight.small, color: colors.textSecondary },
});
