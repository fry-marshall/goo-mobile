import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Chip } from '@/components/chip';
import { Icon } from '@/components/icon';
import { BRAND_MODELS, BRAND_SHORTCUTS, SHORTCUTS_COUNT } from '@/features/vehicles/brands';
import { colors, sizes, spacing } from '@/theme';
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
  /** « Les plus courantes » / « Les plus courants » above the shortcuts. */
  hint: string;
  /** Brands in tiles three by three; models in chips. */
  tiles?: boolean;
  onPick: (name: string) => void;
};

function NameSearch({ placeholder, names, shortcuts, hint, tiles = false, onPick }: SearchProps) {
  const [text, setText] = useState('');
  const typed = text.trim();
  const found = matches(names, shortcuts, text);
  const exact = names.some((name) => normalize(name) === normalize(typed));

  return (
    <View style={styles.search}>
      <View style={styles.field}>
        <View style={styles.searchIcon}>
          <Icon name="search-grey" size={20} />
        </View>
        <TextInput
          accessibilityLabel={placeholder}
          placeholder={placeholder}
          placeholderTextColor={colors.textFaint}
          value={text}
          onChangeText={setText}
          autoCorrect={false}
          style={styles.input}
        />
      </View>
      {typed ? null : <Text style={styles.hint}>{hint}</Text>}
      <View style={tiles ? styles.tiles : styles.choices}>
        {found.map((name) =>
          tiles ? (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityLabel={name}
              onPress={() => onPick(name)}
              style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
            >
              <Text style={styles.tileText} numberOfLines={1}>
                {name}
              </Text>
            </Pressable>
          ) : (
            <Chip key={name} label={name} onPress={() => onPick(name)} />
          ),
        )}
      </View>
      {typed && !exact ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Utiliser « ${typed} »`}
          onPress={() => onPick(typed)}
          style={styles.use}
        >
          <Text style={styles.useLabel}>{`Utiliser « ${typed} »`}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Picked({ kind, label, onChange }: { kind: string; label: string; onChange: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Changer ${label}`}
      onPress={onChange}
      style={styles.picked}
    >
      <Text style={styles.pickedKind}>
        {`${kind}  `}
        <Text style={styles.pickedText}>{label}</Text>
      </Text>
      <Text style={styles.changeText}>Changer</Text>
    </Pressable>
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
        hint="Les plus courantes"
        tiles
        onPick={(name) => onChange({ brand: name, model: '' })}
      />
    );
  }

  const models = BRAND_MODELS[brand] ?? [];
  return (
    <View style={styles.search}>
      <Picked kind="Marque" label={brand} onChange={() => onChange({ brand: '', model: '' })} />
      {model ? (
        <Picked kind="Modèle" label={model} onChange={() => onChange({ brand, model: '' })} />
      ) : (
        <NameSearch
          placeholder="Cherchez le modèle"
          names={models}
          shortcuts={models.slice(0, SHORTCUTS_COUNT)}
          hint="Les plus courants"
          onPick={(name) => onChange({ brand, model: name })}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  search: { gap: spacing.md },
  field: { justifyContent: 'center' },
  searchIcon: { position: 'absolute', left: 14, zIndex: 1 },
  input: {
    height: sizes.button,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingLeft: 42,
    paddingRight: spacing.lg,
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    backgroundColor: colors.surface,
  },
  hint: { marginBottom: -6, fontSize: 14, color: colors.textMuted },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    flexBasis: '31%',
    flexGrow: 1,
    height: sizes.button,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  tileText: { fontSize: 16, fontWeight: '700', color: colors.text },
  pressed: { opacity: 0.6 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  use: {
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  useLabel: { fontSize: 17, fontWeight: '600', color: colors.text },
  picked: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: sizes.button,
    paddingHorizontal: spacing.lg,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pickedKind: { fontSize: 15, color: colors.textMuted },
  pickedText: { fontSize: 17, fontWeight: '700', color: colors.text },
  changeText: { fontSize: 15, fontWeight: '700', color: colors.link },
});
