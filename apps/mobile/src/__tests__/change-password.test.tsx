import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { api } from '@/api';
import { MOCK_WRONG_PASSWORD } from '@/api/mock';
import { resetMock } from '@/api/mock/testUtils';
import { renderWithProviders } from '@/test/render';
import ChangePassword from '@/app/(app)/profile/change-password';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
}));

/** Change Password against the mock API. */
describe('ChangePassword', () => {
  beforeEach(() => {
    resetMock();
    jest.clearAllMocks();
  });

  async function fill(current: string, next: string, confirm = next) {
    await fireEvent.changeText(screen.getByLabelText('Current Password'), current);
    await fireEvent.changeText(screen.getByLabelText('New Password'), next);
    await fireEvent.changeText(screen.getByLabelText('Confirm New Password'), confirm);
    // The screen title and the button share the text; the button is last.
    const buttons = screen.getAllByText('Change Password');
    await fireEvent.press(buttons[buttons.length - 1]!);
  }

  it('changes the password, signs out and asks for a fresh sign-in', async () => {
    await renderWithProviders(<ChangePassword />);
    await fill('Old-pass1', 'New-pass2');

    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith({
        pathname: '/login',
        params: { notice: 'Your password has been changed. Sign in with your new password.' },
      }),
    );
    expect(await api.auth.getAccessToken()).toBeNull();
  });

  it('shows a wrong current password under that field', async () => {
    await renderWithProviders(<ChangePassword />);
    await fill(MOCK_WRONG_PASSWORD, 'New-pass2');
    expect(await screen.findByText('Your current password is incorrect')).toBeTruthy();
    expect(router.push).not.toHaveBeenCalled();
  });

  it('applies the password policy and the confirm box', async () => {
    await renderWithProviders(<ChangePassword />);
    await fill('Old-pass1', 'newpass22');
    expect(await screen.findByText('Add at least 1 uppercase letter')).toBeTruthy();
    expect(screen.getByLabelText('At least 1 uppercase letter: not met')).toBeTruthy();

    await fill('Old-pass1', 'New-pass2', 'New-pass3');
    expect(await screen.findByText('Passwords do not match')).toBeTruthy();
  });

  it('refuses the same password again', async () => {
    await renderWithProviders(<ChangePassword />);
    await fill('Same-pass1', 'Same-pass1');
    expect(
      await screen.findByText('Choose a password different from your current one'),
    ).toBeTruthy();
  });
});
