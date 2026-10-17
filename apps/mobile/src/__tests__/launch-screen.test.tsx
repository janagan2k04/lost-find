import { screen } from '@testing-library/react-native';
import { LaunchScreen } from '@/components';
import { renderWithProviders } from '@/test/render';

// Jest has no app config, so give it a version to show.
jest.mock('expo-constants', () => ({ expoConfig: { version: '1.0.0' } }));

/** Launch screen shown while the session loads. */
describe('LaunchScreen', () => {
  it('shows the logo, a loading indicator and the app version', async () => {
    await renderWithProviders(<LaunchScreen />);
    expect(screen.getByLabelText('Lost Find, University of Colombo')).toBeTruthy();
    expect(screen.getByRole('progressbar')).toBeTruthy();
    expect(screen.getByText('Version 1.0.0')).toBeTruthy();
  });
});
