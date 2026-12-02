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

/**
 * Every text of the app is drawn 8 % smaller than its token: on a real phone the prototype's
 * sizes read too big (recette of 2/12). One place, so the tokens keep the prototype's values.
 */
export const TEXT_SCALE = 0.92;

/** The phone's own text size setting may grow a text, but not past this. */
export const MAX_FONT_SCALE = 1.3;

function scaled(value: number | undefined): number | undefined {
  return value === undefined ? undefined : Math.round(value * TEXT_SCALE * 2) / 2;
}

function withScale(style: TextStyle): TextStyle {
  if (style.fontSize === undefined && style.lineHeight === undefined) return style;
  return { ...style, fontSize: scaled(style.fontSize), lineHeight: scaled(style.lineHeight) };
}

/** A nested Text without its own weight keeps the font of its parent. */
export function withFont(
  style: TextStyle | undefined | null,
  nested = false,
): TextStyle | undefined {
  const flat = style ?? {};
  if (flat.fontFamily || (nested && flat.fontWeight === undefined)) {
    return style ? withScale(style) : undefined;
  }
  const { fontWeight, ...rest } = flat;
  return withScale({ ...rest, fontFamily: familyFor(fontWeight) });
}

const InText = createContext(false);

/** React Native's Text, in Instrument Sans. */
export function Text({ style, ...props }: ComponentProps<typeof NativeText>) {
  const nested = useContext(InText);
  const text = (
    <NativeText
      maxFontSizeMultiplier={MAX_FONT_SCALE}
      {...props}
      style={withFont(StyleSheet.flatten(style), nested)}
    />
  );
  return nested ? text : <InText.Provider value>{text}</InText.Provider>;
}

/** React Native's TextInput, in Instrument Sans. */
export function TextInput({ style, ...props }: ComponentProps<typeof NativeTextInput>) {
  return (
    <NativeTextInput
      maxFontSizeMultiplier={MAX_FONT_SCALE}
      {...props}
      style={withFont(StyleSheet.flatten(style))}
    />
  );
}
