import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { api } from '@/api';
import { MOCK_SIGN_IN_CODE, mockControls } from '@/api/mock';
import { resetMock } from '@/api/mock/testUtils';
import { renderWithProviders } from '@/test/render';
import Login from '@/app/login';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
}));

const EMAIL = '2024cs086@stu.ucsc.cmb.ac.lk';

/** The Login screen against the mock API: email address, then the emailed code. */
describe('Login', () => {
  beforeEach(async () => {
    resetMock();
    await api.auth.signOut();
    jest.clearAllMocks();
  });

  afterEach(() => jest.useRealTimers());

  async function sendCode(email = EMAIL) {
    await renderWithProviders(<Login />);
    await fireEvent.changeText(screen.getByLabelText('University Email Address'), email);
    await fireEvent.press(screen.getByText('Send Code'));
  }

  async function enterCode(code: string) {
    await fireEvent.changeText(await screen.findByLabelText('Code'), code);
    await fireEvent.press(screen.getByText('Sign In'));
  }

  it('accepts only university addresses', async () => {
    await sendCode('someone@gmail.com');
    expect(await screen.findByText(/Use your University of Colombo email/)).toBeTruthy();
    expect(screen.queryByLabelText('Code')).toBeNull();
  });

  it('signs in with the emailed code and hands over to the gate', async () => {
    await sendCode();
    expect(await screen.findByText(`Enter the 6-digit code we sent to ${EMAIL}`)).toBeTruthy();
    await enterCode(MOCK_SIGN_IN_CODE);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
    expect(await api.auth.getAccessToken()).not.toBeNull();
  });

  it('checks the length of the code before sending it', async () => {
    await sendCode();
    await enterCode('123');
    expect(await screen.findByText('Enter the 6-digit code')).toBeTruthy();
  });

  it('shows a wrong code under the field and stays on the step', async () => {
    await sendCode();
    await enterCode('000000');
    expect(await screen.findByText(/The code is incorrect or has expired/)).toBeTruthy();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('explains a locked account', async () => {
    mockControls.set({ signInRefusal: 'ACCOUNT_LOCKED' });
    await sendCode();
    await enterCode(MOCK_SIGN_IN_CODE);
    expect(await screen.findByText(/Your account is locked/)).toBeTruthy();
  });

  it('sends a new code after the cooldown', async () => {
    jest.useFakeTimers();
    await sendCode();
    expect(await screen.findByText('Resend code in 30s')).toBeTruthy();
    const startSignIn = jest.spyOn(api.auth, 'startSignIn');
    for (let i = 0; i < 30; i++) await act(async () => jest.advanceTimersByTime(1000));

    await fireEvent.press(screen.getByText('Resend code'));
    expect(await screen.findByText('We sent you a new code.')).toBeTruthy();
    expect(startSignIn).toHaveBeenCalledWith({ email: EMAIL });
    expect(screen.getByText('Resend code in 30s')).toBeTruthy();
  });

  it('lets the user go back and change the address', async () => {
    await sendCode();
    await fireEvent.press(await screen.findByText('Use a different email'));
    expect(screen.getByLabelText('University Email Address')).toBeTruthy();
  });
});
