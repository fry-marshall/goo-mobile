import { act, fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import { useState } from 'react';
import { DeviceEventEmitter, Platform, Pressable, View } from 'react-native';

import { Sheet } from '@/components/sheet';
import { Text } from '@/components/text';

// A screen that applies the days only when the sheet is validated.
function DaysPicker() {
  const [days, setDays] = useState('27 nov.');
  const [draft, setDraft] = useState(days);
  const [open, setOpen] = useState(true);
  return (
    <View>
      <Text>Jours : {days}</Text>
      {open ? (
        <Sheet
          title="Quand ?"
          validateLabel="Valider"
          onValidate={() => {
            setDays(draft);
            setOpen(false);
          }}
          onClose={() => {
            setDraft(days);
            setOpen(false);
          }}
        >
          <Pressable role="button" aria-label="28 nov." onPress={() => setDraft('28 nov.')}>
            <Text>28 nov.</Text>
          </Pressable>
        </Sheet>
      ) : null}
    </View>
  );
}

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('Common rules — Sheet', () => {
  describe('changes nothing when the sheet is closed without validating', () => {
    it('shows its title and its content', async () => {
      await render(
        <Sheet title="Quand ?" onClose={jest.fn()}>
          <Text>Aujourd’hui</Text>
        </Sheet>,
      );

      expect(screen.getByText('Quand ?')).toBeOnTheScreen();
      expect(screen.getByText('Aujourd’hui')).toBeOnTheScreen();
    });

    it('closes without validating when "Fermer" is pressed', async () => {
      const user = userEvent.setup();
      const onValidate = jest.fn();
      const onClose = jest.fn();
      await render(
        <Sheet title="Quand ?" validateLabel="Valider" onValidate={onValidate} onClose={onClose}>
          <Text>Aujourd’hui</Text>
        </Sheet>,
      );

      await user.press(screen.getByRole('button', { name: 'Fermer' }));

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onValidate).not.toHaveBeenCalled();
    });

    it('validates when the validate button is pressed', async () => {
      const user = userEvent.setup();
      const onValidate = jest.fn();
      await render(
        <Sheet title="Quand ?" validateLabel="Valider" onValidate={onValidate} onClose={jest.fn()}>
          <Text>Aujourd’hui</Text>
        </Sheet>,
      );

      await user.press(screen.getByRole('button', { name: 'Valider' }));

      expect(onValidate).toHaveBeenCalledTimes(1);
    });

    it('cannot be validated while the choice is incomplete', async () => {
      await render(
        <Sheet
          title="Quand ?"
          validateLabel="Valider"
          validateDisabled
          onValidate={jest.fn()}
          onClose={jest.fn()}
        >
          <Text>Aujourd’hui</Text>
        </Sheet>,
      );

      expect(screen.getByRole('button', { name: 'Valider' })).toBeDisabled();
    });

    it('keeps the previous days when a new choice is closed without validating', async () => {
      const user = userEvent.setup();
      await render(<DaysPicker />);

      await user.press(screen.getByRole('button', { name: '28 nov.' }));
      await user.press(screen.getByRole('button', { name: 'Fermer' }));

      expect(screen.getByText('Jours : 27 nov.')).toBeOnTheScreen();
    });

    it('applies the new days once validated', async () => {
      const user = userEvent.setup();
      await render(<DaysPicker />);

      await user.press(screen.getByRole('button', { name: '28 nov.' }));
      await user.press(screen.getByRole('button', { name: 'Valider' }));

      expect(screen.getByText('Jours : 28 nov.')).toBeOnTheScreen();
    });
  });

  describe('rises above the keyboard as soon as it opens, on Android as on iPhone (Shallmar, 13/12)', () => {
    it.each(['ios', 'android'] as const)(
      'lifts the sheet by the keyboard height on %s',
      async (os) => {
        jest.replaceProperty(Platform, 'OS', os);

        await render(
          <Sheet title="Où ?" onClose={jest.fn()}>
            <Text>Lieu</Text>
          </Sheet>,
        );

        await fireEvent(screen.getByTestId('sheet-keyboard'), 'layout', {
          persist: () => undefined,
          nativeEvent: { layout: { x: 0, y: 0, width: 400, height: 800 } },
        });
        await act(async () => {
          const keyboard = {
            endCoordinates: { screenX: 0, screenY: 500, width: 400, height: 300 },
          };
          DeviceEventEmitter.emit(os === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', keyboard);
        });

        expect(screen.getByTestId('sheet-keyboard')).toHaveStyle({ paddingBottom: 300 });
      },
    );
  });
});
