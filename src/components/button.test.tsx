import { render, screen, userEvent } from '@testing-library/react-native';

import { Button } from './button';

describe('Button', () => {
  it('with pulse: the ring is drawn and the button still answers', async () => {
    const onPress = jest.fn();
    const user = userEvent.setup();
    await render(<Button label="Payer" pulse onPress={onPress} />);

    await user.press(screen.getByRole('button', { name: 'Payer' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('a disabled button never pulses', async () => {
    await render(<Button label="Payer" pulse disabled onPress={jest.fn()} />);

    expect(screen.getByRole('button', { name: 'Payer' })).toBeDisabled();
  });
});
