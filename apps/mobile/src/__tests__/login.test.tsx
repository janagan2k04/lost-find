import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { api } from '@/api';
import { mockControls } from '@/api/mock';
import { resetMock } from '@/api/mock/testUtils';
import { renderWithProviders } from '@/test/render';
import Login from '@/app/login';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({}),
}));

/** The Login screen against the mock API, with the refusal control standing in for Asgardeo. */
describe('Login', () => {
  beforeEach(async () => {
    resetMock();
    await api.auth.signOut();
    jest.clearAllMocks();
  });

  async function fillAndSubmit(email = '2024cs086@stu.ucsc.cmb.ac.lk', password = 'secret123') {
    await fireEvent.changeText(screen.getByLabelText('University Email Address'), email);
    await fireEvent.changeText(screen.getByLabelText('Password'), password);
    await fireEvent.press(screen.getByText('Sign In'));
  }

  it('checks the fields before asking Asgardeo', async () => {
    await renderWithProviders(<Login />);
    await fireEvent.press(screen.getByText('Sign In'));
    expect(await screen.findByText('Enter a valid email address')).toBeTruthy();
    expect(screen.getByText('Enter your password')).toBeTruthy();
  });

  it('signs in and hands over to the gate', async () => {
    await renderWithProviders(<Login />);
    await fillAndSubmit();
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
    expect(await api.auth.getAccessToken()).not.toBeNull();
  });

  it('shows a wrong password under the form and clears the password', async () => {
    mockControls.set({ signInRefusal: 'INVALID_CREDENTIALS' });
    await renderWithProviders(<Login />);
    await fillAndSubmit();
    expect(await screen.findByText(/Incorrect email or password/)).toBeTruthy();
    expect(screen.getByLabelText('Password').props.value).toBe('');
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('sends an unverified address to Check your email', async () => {
    mockControls.set({ signInRefusal: 'EMAIL_NOT_VERIFIED' });
    await renderWithProviders(<Login />);
    await fillAndSubmit();
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith({
        pathname: '/check-email',
        params: { email: '2024cs086@stu.ucsc.cmb.ac.lk' },
      }),
    );
  });

  it('explains a locked account', async () => {
    mockControls.set({ signInRefusal: 'ACCOUNT_LOCKED' });
    await renderWithProviders(<Login />);
    await fillAndSubmit();
    expect(await screen.findByText(/Your account is locked/)).toBeTruthy();
  });

  it('opens Forgot Password with the typed email', async () => {
    await renderWithProviders(<Login />);
    await fireEvent.changeText(
      screen.getByLabelText('University Email Address'),
      ' 2024cs086@stu.ucsc.cmb.ac.lk ',
    );
    await fireEvent.press(screen.getByText('Forgot Password?'));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/forgot-password',
      params: { email: '2024cs086@stu.ucsc.cmb.ac.lk' },
    });
  });

  it('links to Register', async () => {
    await renderWithProviders(<Login />);
    await fireEvent.press(screen.getByText('Register'));
    expect(router.replace).toHaveBeenCalledWith('/register');
  });
});
