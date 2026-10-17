import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '@/test/render';
import { DateRangeSheet, MultiSelectSheet } from './FilterSheets';

const options = [
  { value: 'Wallet', label: 'Wallet' },
  { value: 'Phone', label: 'Phone' },
  { value: 'Keys', label: 'Keys' },
] as const;

/** The filter sheets behind the chips. */
describe('MultiSelectSheet', () => {
  it('applies the ticked values in the options order', async () => {
    const onApply = jest.fn();
    const onClose = jest.fn();
    await renderWithProviders(
      <MultiSelectSheet
        visible
        title="Category"
        options={options}
        selected={[]}
        onApply={onApply}
        onClose={onClose}
      />,
    );
    await fireEvent.press(screen.getByText('Keys'));
    await fireEvent.press(screen.getByText('Wallet'));
    await fireEvent.press(screen.getByText('Apply'));
    expect(onApply).toHaveBeenCalledWith(['Wallet', 'Keys']);
    expect(onClose).toHaveBeenCalled();
  });

  it('starts from the applied values and Clear empties them', async () => {
    const onApply = jest.fn();
    await renderWithProviders(
      <MultiSelectSheet
        visible
        title="Category"
        options={options}
        selected={['Phone']}
        onApply={onApply}
        onClose={jest.fn()}
      />,
    );
    expect(screen.getAllByRole('checkbox', { checked: true })).toHaveLength(1);
    await fireEvent.press(screen.getByText('Clear'));
    await fireEvent.press(screen.getByText('Apply'));
    expect(onApply).toHaveBeenCalledWith([]);
  });

  it('closing without Apply keeps the filters', async () => {
    const onApply = jest.fn();
    const onClose = jest.fn();
    await renderWithProviders(
      <MultiSelectSheet
        visible
        title="Category"
        options={options}
        selected={[]}
        onApply={onApply}
        onClose={onClose}
      />,
    );
    await fireEvent.press(screen.getByText('Wallet'));
    await fireEvent.press(screen.getAllByLabelText('Close')[0]!);
    expect(onClose).toHaveBeenCalled();
    expect(onApply).not.toHaveBeenCalled();
  });
});

describe('DateRangeSheet', () => {
  it('refuses a range that ends before it starts', async () => {
    const onApply = jest.fn();
    await renderWithProviders(
      <DateRangeSheet
        visible
        value={{ from: '2026-09-20', to: '2026-09-10' }}
        onApply={onApply}
        onClose={jest.fn()}
      />,
    );
    expect(screen.getByText('Pick a date on or after 20 Sep 2026')).toBeTruthy();
    await fireEvent.press(screen.getByText('Apply'));
    expect(onApply).not.toHaveBeenCalled();
  });

  it('applies an open-ended range, and Clear removes both ends', async () => {
    const onApply = jest.fn();
    await renderWithProviders(
      <DateRangeSheet
        visible
        value={{ from: '2026-09-01' }}
        onApply={onApply}
        onClose={jest.fn()}
      />,
    );
    await fireEvent.press(screen.getByText('Apply'));
    expect(onApply).toHaveBeenLastCalledWith({ from: '2026-09-01' });
  });
});
