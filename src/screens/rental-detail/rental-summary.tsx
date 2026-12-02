import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { callPhone, openWhatsApp } from '@/lib/links';
import { formatPhone } from '@/lib/phone';
import { colors, fontSize, lineHeight, radii, spacing } from '@/theme';
import { Text } from '@/components/text';

/**
 * The parts shared by « Ma location » (renter) and the owner's rental, so both read the same
 * way (Shallmar, 2/12: « aligne ça sur comment ça s'affiche quand il doit payer »).
 */

export type ChipTone = 'toAct' | 'waiting' | 'good' | 'neutral';

/** The prototype's chips, to the digit. */
const CHIP_COLORS: Record<ChipTone, { color: string; backgroundColor: string }> = {
  toAct: { color: '#B3261E', backgroundColor: '#FCE8E6' },
  waiting: { color: '#8A4B00', backgroundColor: '#FFF1DC' },
  good: { color: '#0A6B26', backgroundColor: '#E3F4E8' },
  neutral: { color: colors.textMuted, backgroundColor: '#F1EFEB' },
};

/** The photo (170 px, radius 20), then the car name with its coloured state on the right. */
export function RentalHeader({
  photo,
  name,
  state,
  tone,
}: {
  photo: string | null | undefined;
  name: string;
  state: string;
  tone: ChipTone;
}) {
  return (
    <>
      <Image
        source={photo ?? undefined}
        style={styles.photo}
        contentFit="cover"
        accessible={false}
      />
      <View style={styles.nameRow}>
        <Text style={styles.title}>{name}</Text>
        <Text style={[styles.state, CHIP_COLORS[tone]]}>{state}</Text>
      </View>
    </>
  );
}

/** A row of the card, with the prototype's separator under it (but the last one). */
export function Line({
  label,
  children,
  last = false,
}: {
  label: string;
  children: ReactNode;
  last?: boolean;
}) {
  return (
    <View style={[styles.line, !last && styles.separated]}>
      <Text style={styles.lineLabel}>{label}</Text>
      {typeof children === 'string' ? <Text style={styles.lineValue}>{children}</Text> : children}
    </View>
  );
}

/** Prototype « .card » with padding 0 16 px: the rows carry their own 12 px and separators. */
export function Lines({ children }: { children: ReactNode }) {
  return <View style={styles.lines}>{children}</View>;
}

/** "Total" 18 px bold; "Pour vous" in green. */
export function Amount({ value, received = false }: { value: string; received?: boolean }) {
  return <Text style={[styles.total, received && styles.received]}>{value}</Text>;
}

function RoundAction({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.roundAction, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  );
}

/**
 * The other person once paid (prototype): the initial, "Koffi, le propriétaire", the number,
 * and two green rounds to call or write on WhatsApp.
 */
export function ContactCard({
  name,
  role,
  phone,
}: {
  name: string;
  role: 'le propriétaire' | 'le client';
  phone: string;
}) {
  return (
    <View style={styles.contact}>
      <View style={styles.initial}>
        <Text style={styles.initialText}>{name.charAt(0).toUpperCase()}</Text>
      </View>
      <View style={styles.contactTexts}>
        <Text style={styles.contactRole} numberOfLines={1}>{`${name}, ${role}`}</Text>
        <Text style={styles.contactPhone} numberOfLines={1}>
          {formatPhone(phone)}
        </Text>
      </View>
      <RoundAction label={`Appeler ${name}`} onPress={() => void callPhone(phone)}>
        <Image
          source={require('@/assets/icons/call.svg')}
          style={styles.actionIcon}
          accessible={false}
        />
      </RoundAction>
      <RoundAction label={`WhatsApp ${name}`} onPress={() => void openWhatsApp(phone)}>
        <Image
          source={require('@/assets/icons/whatsapp.svg')}
          style={styles.actionIcon}
          accessible={false}
        />
      </RoundAction>
    </View>
  );
}

/** A grey centred line under the card, as « Le numéro de Koffi s'affiche ici dès que… ». */
export function Note({ children }: { children: string }) {
  return <Text style={styles.note}>{children}</Text>;
}

const styles = StyleSheet.create({
  photo: { width: '100%', height: 170, borderRadius: 20, backgroundColor: colors.neutralSoft },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { flex: 1, fontSize: 22, lineHeight: 28, fontWeight: '700', color: colors.text },
  // Prototype: 13 px bold, padding 5 px 10 px, radius 12.
  state: {
    fontSize: 13,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    overflow: 'hidden',
  },
  lines: {
    paddingHorizontal: spacing.lg,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surface,
  },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  separated: { borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  lineLabel: { fontSize: 15, color: colors.textMuted },
  lineValue: { flex: 1, textAlign: 'right', fontSize: 15, fontWeight: '700', color: colors.text },
  total: { fontSize: 18, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
  received: { color: colors.received },
  contact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surface,
  },
  initial: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFE3C2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialText: { fontSize: 18, fontWeight: '700', color: colors.text },
  contactTexts: { flex: 1, minWidth: 0 },
  contactRole: { fontSize: 13, color: colors.textMuted },
  contactPhone: { fontSize: 17, fontWeight: '700', color: colors.text },
  roundAction: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E3F4E8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionIcon: { width: 20, height: 20 },
  pressed: { opacity: 0.7 },
  note: {
    fontSize: fontSize.small,
    lineHeight: lineHeight.small,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
