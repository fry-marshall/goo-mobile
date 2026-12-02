import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { fontFamily } from '@/theme';

import { Text } from './text';

function familyOf(label: string) {
  return StyleSheet.flatten(screen.getByText(label).props.style)?.fontFamily;
}

describe('Text', () => {
  it('uses Instrument Sans, one file per weight', async () => {
    await render(
      <>
        <Text>Normal</Text>
        <Text style={{ fontWeight: '600' }}>Demi-gras</Text>
        <Text style={{ fontWeight: '700' }}>Gras</Text>
      </>,
    );

    expect(familyOf('Normal')).toBe(fontFamily.regular);
    expect(familyOf('Demi-gras')).toBe(fontFamily.semibold);
    expect(familyOf('Gras')).toBe(fontFamily.bold);
  });

  it('lets a nested text keep the weight of its parent', async () => {
    await render(
      <Text style={{ fontWeight: '700' }}>
        Total <Text>75 000 F</Text>
      </Text>,
    );

    expect(
      StyleSheet.flatten(screen.getByText('75 000 F').props.style)?.fontFamily,
    ).toBeUndefined();
  });
});

describe('Text size', () => {
  it('draws every text 8 % smaller than its token, rounded to the half point', async () => {
    await render(<Text style={{ fontSize: 16, lineHeight: 22 }}>Bonjour</Text>);

    expect(screen.getByText('Bonjour')).toHaveStyle({ fontSize: 14.5, lineHeight: 20 });
  });

  it('lets the phone grow a text, up to 1.3 times', async () => {
    await render(<Text>Bonjour</Text>);

    expect(screen.getByText('Bonjour').props.maxFontSizeMultiplier).toBe(1.3);
  });
});
