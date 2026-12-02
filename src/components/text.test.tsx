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
