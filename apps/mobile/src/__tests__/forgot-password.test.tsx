import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { api } from '@/api';
import { MOCK_RECOVERY_CODE } from '@/api/mock/passwordRecovery';
import { resetMock } from '@/api/mock/testUtils';
import { renderWithProviders } from '@/test/render';
import ForgotPassword from '@/app/forgot-password';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({ email: '2024cs086@stu.ucsc.cmb.ac.lk' }),
}));

/** Forgot Password against the mock flow: email → code → new password. */
describe('ForgotPassword', () => {
  beforeEach(() => {
    resetMock();
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  async function sendCode() {
    await renderWithProviders(<ForgotPassword />);
    // The email typed on the Login screen is filled in already.
    expect((await screen.findByLabelText('Email')).props.value).toBe(
      '2024cs086@stu.ucsc.cmb.ac.lk',
    );
    await fireEvent.press(screen.getByText('Send Code'));
    await screen.findByText('Check Your Email');
  }

  it('resets the password in three steps', async () => {
    await sendCode();
    await fireEvent.changeText(screen.getByLabelText('Code'), MOCK_RECOVERY_CODE);
    await fireEvent.press(screen.getByText('Verify'));

    await fireEvent.changeText(await screen.findByLabelText('New Password'), 'Newpass123');
    await fireEvent.changeText(screen.getByLabelText('Confirm New Password'), 'Newpass123');
    await fireEvent.press(screen.getByText('Reset Password'));

    expect(await screen.findByText('Password changed')).toBeTruthy();
    await fireEvent.press(screen.getByText('Go to Sign In'));
    expect(router.replace).toHaveBeenCalledWith('/login');
  });

  it('resends the code without sending what is in the box', async () => {
    await sendCode();
    await fireEvent.changeText(screen.getByLabelText('Code'), '12');
    await fireEvent.press(screen.getByText('Resend Code'));
    expect(
      await screen.findByText('If the email has an account, a new code is on its way.'),
    ).toBeTruthy();
    expect(screen.queryByText('The code is incorrect. Please try again.')).toBeNull();
  });

  it("shows Asgardeo's refusal of a wrong code", async () => {
    await sendCode();
    await fireEvent.changeText(screen.getByLabelText('Code'), '000000');
    await fireEvent.press(screen.getByText('Verify'));
    expect(await screen.findByText('The code is incorrect. Please try again.')).toBeTruthy();
  });

  it("uses Asgardeo's own confirm box instead of adding a second one", async () => {
    jest.spyOn(api.auth, 'startPasswordRecovery').mockResolvedValueOnce({
      status: 'step',
      flowId: 'flow-1',
      title: 'Reset Password',
      messages: [],
      fields: [
        { id: 'password', label: 'Password', kind: 'password', required: true },
        { id: 'confirmPassword', label: 'Confirm Password', kind: 'password', required: true },
      ],
      actions: [{ id: 'reset', label: 'Continue', resend: false }],
      error: null,
    });
    const send = jest.spyOn(api.auth, 'continuePasswordRecovery');

    await renderWithProviders(<ForgotPassword />);
    await fireEvent.changeText(await screen.findByLabelText('Password'), 'Newpass123');
    expect(screen.queryByLabelText('Confirm New Password')).toBeNull();

    await fireEvent.changeText(screen.getByLabelText('Confirm Password'), 'different1');
    await fireEvent.press(screen.getByText('Continue'));
    expect(await screen.findByText('Passwords do not match')).toBeTruthy();
    expect(send).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByLabelText('Confirm Password'), 'Newpass123');
    await fireEvent.press(screen.getByText('Continue'));
    await waitFor(() =>
      expect(send).toHaveBeenCalledWith({
        flowId: 'flow-1',
        actionId: 'reset',
        inputs: { password: 'Newpass123', confirmPassword: 'Newpass123' },
      }),
    );
  });

  it('checks the new password before sending it', async () => {
    await sendCode();
    await fireEvent.changeText(screen.getByLabelText('Code'), MOCK_RECOVERY_CODE);
    await fireEvent.press(screen.getByText('Verify'));

    await fireEvent.changeText(await screen.findByLabelText('New Password'), 'short');
    await fireEvent.press(screen.getByText('Reset Password'));
    expect(await screen.findByText('Use 8 to 30 characters')).toBeTruthy();

    // The checklist under the field shows which rules are met so far.
    await fireEvent.changeText(screen.getByLabelText('New Password'), 'newpass123');
    expect(screen.getByLabelText('At least 1 number: met')).toBeTruthy();
    expect(screen.getByLabelText('At least 1 uppercase letter: not met')).toBeTruthy();
    await fireEvent.press(screen.getByText('Reset Password'));
    expect(await screen.findByText('Add at least 1 uppercase letter')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('New Password'), 'Newpass123');
    await fireEvent.changeText(screen.getByLabelText('Confirm New Password'), 'different1');
    await fireEvent.press(screen.getByText('Reset Password'));
    expect(await screen.findByText('Passwords do not match')).toBeTruthy();
    expect(screen.queryByText('Password changed')).toBeNull();
  });
});
