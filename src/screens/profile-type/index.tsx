import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { useAuthFlowStore, type SignupProfile } from '@/features/auth/auth-flow-store';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';
import { Text, TextInput } from '@/components/text';

type Role = SignupProfile['role'];

const ROLES: { role: Role; label: string }[] = [
  { role: 'individual', label: 'Un particulier' },
  { role: 'professional', label: 'Une entreprise' },
];

type FieldProps = {
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
};

function Field({ label, placeholder, value, onChange }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholder={placeholder}
        placeholderTextColor={colors.textFaint}
        value={value}
        onChangeText={onChange}
        autoCapitalize="words"
        style={styles.input}
      />
    </View>
  );
}

export function ProfileTypeScreen() {
  const updateFlow = useAuthFlowStore((state) => state.update);
  const [role, setRole] = useState<Role | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [companyName, setCompanyName] = useState('');

  const profile: SignupProfile | null =
    role === 'individual' && firstName.trim() && lastName.trim()
      ? { role, firstName: firstName.trim(), lastName: lastName.trim() }
      : role === 'professional' && companyName.trim()
        ? { role, companyName: companyName.trim() }
        : null;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.body}>
          <BackButton />
          <Text accessibilityRole="header" style={styles.title}>
            Vous êtes…
          </Text>
          <View style={styles.roles}>
            {ROLES.map((item) => {
              const selected = item.role === role;
              return (
                <Pressable
                  key={item.role}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  accessibilityState={{ selected }}
                  onPress={() => setRole(item.role)}
                  style={[styles.role, selected && styles.roleSelected]}
                >
                  <Text style={[styles.roleLabel, selected && styles.roleLabelSelected]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {role === 'individual' ? (
            <>
              <Field
                label="Votre prénom"
                placeholder="Ex. Awa"
                value={firstName}
                onChange={setFirstName}
              />
              <Field
                label="Votre nom"
                placeholder="Ex. Koné"
                value={lastName}
                onChange={setLastName}
              />
            </>
          ) : null}
          {role === 'professional' ? (
            <Field
              label="Nom de la société"
              placeholder="Ex. Kouassi Auto"
              value={companyName}
              onChange={setCompanyName}
            />
          ) : null}
        </View>
        <View style={styles.footer}>
          <Button
            label="Continuer"
            disabled={!profile}
            onPress={() => {
              if (!profile) return;
              updateFlow({ profile });
              router.push('/choose-pin');
            }}
          />
          <Text style={styles.legal}>
            En continuant, vous acceptez{' '}
            <Text
              accessibilityRole="link"
              onPress={() => router.push('/privacy')}
              style={styles.legalLink}
            >
              nos règles et la confidentialité
            </Text>
            .
          </Text>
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
  roles: { flexDirection: 'row', gap: spacing.md },
  role: {
    flex: 1,
    minHeight: sizes.button + spacing.xl,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  roleSelected: { borderColor: colors.primary, backgroundColor: colors.primaryTint },
  roleLabel: { fontSize: fontSize.body, fontWeight: '600', color: colors.text },
  roleLabelSelected: { color: colors.primaryStrong },
  field: { gap: spacing.xs },
  label: { fontSize: fontSize.small, fontWeight: '600', color: colors.textSecondary },
  input: {
    minHeight: sizes.button,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    fontSize: fontSize.bodyLarge,
    color: colors.text,
  },
  footer: { padding: spacing.xl, gap: spacing.md },
  legal: { fontSize: fontSize.caption, color: colors.textMuted, textAlign: 'center' },
  legalLink: { textDecorationLine: 'underline', color: colors.link },
});
