import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { UpdateOwnerVehicleDto } from '@/api/generated/model';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { getErrorMessage } from '@/features/errors/messages';
import { VEHICLE_ERROR_MESSAGES } from '@/features/vehicles/messages';
import { useUpdateVehicle } from '@/features/vehicles/use-update-vehicle';
import { colors, fontSize, lineHeight, spacing } from '@/theme';

export type VehicleEditScreenProps = {
  vehicleId: string;
  title: string;
  detail?: string;
  /**
   * The change to send; null while it is not complete. A function prepares it first (a new
   * payout number is added to the account) and answers null when nothing is to be sent.
   */
  change: UpdateOwnerVehicleDto | (() => Promise<UpdateOwnerVehicleDto | null>) | null;
  /** The error of what the screen prepares itself, shown above "Enregistrer". */
  footerError?: ReactNode;
  children: ReactNode;
};

/** A line of the car page changed on its own: saved on this car at once, then back to its page. */
export function VehicleEditScreen({
  vehicleId,
  title,
  detail,
  change,
  footerError,
  children,
}: VehicleEditScreenProps) {
  const update = useUpdateVehicle();
  const [preparing, setPreparing] = useState(false);

  async function prepare(): Promise<UpdateOwnerVehicleDto | null> {
    if (typeof change !== 'function') return change;
    setPreparing(true);
    try {
      return await change();
    } catch {
      return null;
    } finally {
      setPreparing(false);
    }
  }

  async function save() {
    if (!change || update.isPending || preparing) return;
    const data = await prepare();
    if (!data) return;
    update.mutate(
      { id: vehicleId, data },
      {
        onSuccess: () =>
          router.dismissTo({ pathname: '/vehicles/[id]', params: { id: vehicleId } }),
      },
    );
  }

  return (
    <Screen
      keyboardAware
      footer={
        <>
          {footerError}
          {update.isError ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {getErrorMessage(update.error, VEHICLE_ERROR_MESSAGES)}
            </Text>
          ) : null}
          <Button
            label="Enregistrer"
            disabled={change === null}
            loading={update.isPending || preparing}
            needsNetwork
            onPress={() => void save()}
          />
        </>
      }
    >
      <View style={styles.header}>
        <BackButton />
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      {children}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.sm },
  title: {
    fontSize: fontSize.heading,
    lineHeight: lineHeight.heading,
    fontWeight: '700',
    color: colors.text,
  },
  detail: { fontSize: fontSize.body, lineHeight: lineHeight.body, color: colors.textSecondary },
  error: { fontSize: fontSize.small, lineHeight: lineHeight.small, color: colors.danger },
});
