import { fireEvent, render, screen } from '@testing-library/react-native';
import { Input } from './Input';

describe('Input', () => {
  it('shows the red required star after the label', async () => {
    await render(<Input label="Item Title" required value="" onChangeText={jest.fn()} />);
    expect(screen.getByText(' *')).toBeTruthy();
  });

  it('shows the error message instead of the helper text', async () => {
    await render(
      <Input
        label="Contact"
        value=""
        onChangeText={jest.fn()}
        helper="Shown to interested users"
        error="Enter a 10-digit number"
      />,
    );
    expect(screen.getByText('Enter a 10-digit number')).toBeTruthy();
    expect(screen.queryByText('Shown to interested users')).toBeNull();
  });

  it('shows the character counter', async () => {
    await render(
      <Input
        label="Item Title"
        value="Black Wallet"
        onChangeText={jest.fn()}
        maxLength={100}
        showCounter
      />,
    );
    expect(screen.getByText('12/100')).toBeTruthy();
  });

  it('passes typed text to onChangeText', async () => {
    const onChangeText = jest.fn();
    await render(<Input label="Item Title" value="" onChangeText={onChangeText} />);
    await fireEvent.changeText(screen.getByLabelText('Item Title'), 'Keys');
    expect(onChangeText).toHaveBeenCalledWith('Keys');
  });

  it('toggles password visibility with the eye button', async () => {
    await render(<Input label="Password" value="secret123" onChangeText={jest.fn()} secure />);
    expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(true);
    await fireEvent.press(screen.getByLabelText('Show password'));
    expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(false);
  });
});
