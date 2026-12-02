import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { geoGetPlace } from '@/api/generated/geo/geo';
import type { PlaceDetailsResponseDto, PlaceSuggestionResponseDto } from '@/api/generated/model';
import { Sheet } from '@/components/sheet';
import { useSearchStore, type SearchPlace } from '@/features/search/search-store';
import { PLACE_QUERY_MIN_LENGTH, usePlaceSuggestions } from '@/features/search/use-place-search';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';

import { useCurrentPlace } from './use-current-place';
import { Text, TextInput } from '@/components/text';

const TYPING_DELAY_MS = 250;

/** "Plateau, Abidjan, Côte d'Ivoire" → "Plateau, Abidjan" */
function shortLabel(address: string): string {
  return address
    .split(',')
    .slice(0, 2)
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', ');
}

function toSearchPlace(place: PlaceDetailsResponseDto, label?: string): SearchPlace {
  return {
    label: label ?? shortLabel(place.address),
    area: place.area,
    latitude: place.latitude,
    longitude: place.longitude,
  };
}

function useDebounced(text: string): string {
  const [value, setValue] = useState(text);
  useEffect(() => {
    const timer = setTimeout(() => setValue(text), TYPING_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text]);
  return value;
}

export function WhereSheetScreen() {
  const apply = useSearchStore((state) => state.apply);
  const [text, setText] = useState('');
  const query = useDebounced(text.trim());
  const suggestions = usePlaceSuggestions(query);
  const current = useCurrentPlace();
  const [picking, setPicking] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  function close() {
    if (router.canGoBack()) router.back();
    else router.dismissTo('/search');
  }

  function choose(place: SearchPlace) {
    apply({ place });
    router.dismissTo('/search');
  }

  async function pickSuggestion(suggestion: PlaceSuggestionResponseDto) {
    setPicking(suggestion.placeId);
    setFailed(false);
    try {
      const place = await geoGetPlace(suggestion.placeId);
      choose(toSearchPlace(place, shortLabel(suggestion.description) || suggestion.title));
    } catch {
      setFailed(true);
      setPicking(null);
    }
  }

  async function pickCurrent() {
    const place = await current.locate();
    // « Ma position » is named by its area (Cocody), not by a bit of street (« J 93 »).
    if (place) choose(toSearchPlace(place, place.area || undefined));
  }

  const showSuggestions = query.length >= PLACE_QUERY_MIN_LENGTH;

  return (
    <Sheet title="Où voulez-vous la voiture ?" onClose={close}>
      <TextInput
        accessibilityLabel="Ville, quartier ou adresse"
        placeholder="Ville, quartier ou adresse"
        placeholderTextColor={colors.textFaint}
        value={text}
        onChangeText={setText}
        autoFocus
        autoCorrect={false}
        style={styles.input}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ma position actuelle"
        accessibilityState={{ busy: current.status === 'locating' }}
        disabled={current.status === 'locating'}
        onPress={() => void pickCurrent()}
        style={styles.row}
      >
        <Text style={styles.current}>Ma position actuelle</Text>
        {current.status === 'locating' ? <ActivityIndicator color={colors.link} /> : null}
      </Pressable>
      {current.status === 'denied' ? (
        <Text style={styles.message}>
          {"La position n'est pas autorisée. Cherchez plutôt une adresse."}
        </Text>
      ) : null}
      {current.status === 'failed' || failed || suggestions.isError ? (
        <Text style={styles.message}>{"Ce lieu n'a pas pu être trouvé. Réessayez."}</Text>
      ) : null}
      {showSuggestions
        ? (suggestions.data ?? []).map((suggestion) => (
            <Pressable
              key={suggestion.placeId}
              accessibilityRole="button"
              accessibilityLabel={`${suggestion.title}, ${suggestion.description}`}
              accessibilityState={{ busy: picking === suggestion.placeId }}
              disabled={picking !== null}
              onPress={() => void pickSuggestion(suggestion)}
              style={styles.row}
            >
              <View style={styles.texts}>
                <Text style={styles.title}>{suggestion.title}</Text>
                <Text style={styles.description}>{suggestion.description}</Text>
              </View>
            </Pressable>
          ))
        : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: sizes.button,
    borderRadius: radii.md,
    borderWidth: 2,
    borderColor: colors.primary,
    paddingHorizontal: spacing.lg,
    fontSize: fontSize.bodyLarge,
    color: colors.text,
  },
  row: {
    minHeight: sizes.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
    paddingVertical: spacing.sm,
  },
  current: { fontSize: fontSize.body, fontWeight: '600', color: colors.link },
  texts: { flex: 1, gap: spacing.xxs },
  title: { fontSize: fontSize.body, fontWeight: '600', color: colors.text },
  description: { fontSize: fontSize.small, lineHeight: lineHeight.small, color: colors.textMuted },
  message: { fontSize: fontSize.small, lineHeight: lineHeight.small, color: colors.textSecondary },
});
