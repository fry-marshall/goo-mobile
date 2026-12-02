import { type ComponentProps, createContext, useContext } from 'react';
import {
  StyleSheet,
  Text as NativeText,
  TextInput as NativeTextInput,
  type TextStyle,
} from 'react-native';

import { fontFamily } from '@/theme';

/**
 * Instrument Sans has one file per weight, so `fontWeight` picks the file
 * (a custom font ignores `fontWeight` on Android).
 */
function familyFor(weight: TextStyle['fontWeight']): string {
  switch (String(weight ?? '400')) {
    case '500':
    case 'medium':
      return fontFamily.medium;
    case '600':
    case 'semibold':
      return fontFamily.semibold;
    case '700':
    case '800':
    case '900':
    case 'bold':
    case 'heavy':
    case 'black':
      return fontFamily.bold;
    default:
      return fontFamily.regular;
  }
}

/** A nested Text without its own weight keeps the font of its parent. */
export function withFont(
  style: TextStyle | undefined | null,
  nested = false,
): TextStyle | undefined {
  const flat = style ?? {};
  if (flat.fontFamily || (nested && flat.fontWeight === undefined)) return style ?? undefined;
  const { fontWeight, ...rest } = flat;
  return { ...rest, fontFamily: familyFor(fontWeight) };
}

const InText = createContext(false);

/** React Native's Text, in Instrument Sans. */
export function Text({ style, ...props }: ComponentProps<typeof NativeText>) {
  const nested = useContext(InText);
  const text = <NativeText {...props} style={withFont(StyleSheet.flatten(style), nested)} />;
  return nested ? text : <InText.Provider value>{text}</InText.Provider>;
}

/** React Native's TextInput, in Instrument Sans. */
export function TextInput({ style, ...props }: ComponentProps<typeof NativeTextInput>) {
  return <NativeTextInput {...props} style={withFont(StyleSheet.flatten(style))} />;
}
