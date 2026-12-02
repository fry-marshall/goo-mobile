import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Chip } from '@/components/chip';
import { BRAND_MODELS, BRAND_SHORTCUTS, SHORTCUTS_COUNT } from '@/features/vehicles/brands';
import { colors, fontSize, radii, sizes, spacing } from '@/theme';
import { Text, TextInput } from '@/components/text';

export type BrandModelPickerProps = {
  brand: string;
  model: string;
  onChange: (value: { brand: string; model: string }) => void;
};

const MAX_RESULTS = 8;

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
}

/** The shortcuts while nothing is typed, then the names containing the typed letters. */
function matches(names: readonly string[], shortcuts: readonly string[], text: string) {
  const typed = normalize(text);
  if (!typed) return shortcuts;
  return names.filter((name) => normalize(name).includes(typed)).slice(0, MAX_RESULTS);
}

type SearchProps = {
  placeholder: string;
  names: readonly string[];
  shortcuts: readonly string[];
  onPick: (name: string) => void;
};

function NameSearch({ placeholder, names, shortcuts, onPick }: SearchProps) {
  const [text, setText] = useState('');
  const typed = text.trim();
  const found = matches(names, shortcuts, text);
  const exact = names.some((name) => normalize(name) === normalize(typed));

  return (
    <View style={styles.search}>
      <TextInput
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={colors.textFaint}
        value={text}
        onChangeText={setText}
        autoCorrect={false}
        style={styles.input}
      />
      <View style={styles.choices}>
        {found.map((name) => (
          <Chip key={name} label={name} onPress={() => onPick(name)} />
        ))}
      </View>
      {typed && !exact ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Utiliser « ${typed} »`}
          onPress={() => onPick(typed)}
          style={styles.use}
        >
          <Text style={styles.useText}>{`Utiliser « ${typed} »`}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Picked({ label, onChange }: { label: string; onChange: () => void }) {
  return (
    <View style={styles.picked}>
      <Text style={styles.pickedText}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Changer ${label}`}
        onPress={onChange}
        style={styles.change}
      >
        <Text style={styles.useText}>Changer</Text>
      </Pressable>
    </View>
  );
}

/** The brand searched first, then its model; "Utiliser « X »" when it is not in the list. */
export function BrandModelPicker({ brand, model, onChange }: BrandModelPickerProps) {
  if (!brand) {
    return (
      <NameSearch
        placeholder="Cherchez la marque"
        names={Object.keys(BRAND_MODELS)}
        shortcuts={BRAND_SHORTCUTS.slice(0, SHORTCUTS_COUNT)}
        onPick={(name) => onChange({ brand: name, model: '' })}
      />
    );
  }

  const models = BRAND_MODELS[brand] ?? [];
  return (
    <View style={styles.search}>
      <Picked label={brand} onChange={() => onChange({ brand: '', model: '' })} />
      {model ? (
        <Picked label={model} onChange={() => onChange({ brand, model: '' })} />
      ) : (
        <NameSearch
          placeholder="Cherchez le modèle"
          names={models}
          shortcuts={models.slice(0, SHORTCUTS_COUNT)}
          onPick={(name) => onChange({ brand, model: name })}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  search: { gap: spacing.md },
  input: {
    minHeight: sizes.button,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    fontSize: fontSize.bodyLarge,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  use: { minHeight: sizes.touchTarget, justifyContent: 'center' },
  useText: { fontSize: fontSize.body, fontWeight: '600', color: colors.link },
  picked: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: sizes.button,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: colors.neutralSoft,
  },
  pickedText: { fontSize: fontSize.bodyLarge, fontWeight: '700', color: colors.text },
  change: { minHeight: sizes.touchTarget, justifyContent: 'center' },
});
