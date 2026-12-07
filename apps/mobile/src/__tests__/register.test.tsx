import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { resetMock } from '@/api/mock/testUtils';
import { renderWithProviders } from '@/test/render';
import Register from '@/app/register';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
}));

/** Register form validation against the mock API. */
describe('Register', () => {
  beforeEach(() => {
    resetMock();
    jest.clearAllMocks();
  });

  /** Fills every field with valid values; `email` can be overridden. */
  async function fillValidForm(email = '2024cs999@stu.ucsc.cmb.ac.lk') {
    await fireEvent.changeText(screen.getByLabelText('Full Name'), 'Amal Perera');
    await fireEvent.press(screen.getByText('Male'));
    await fireEvent.press(screen.getByLabelText('Faculty'));
    await fireEvent.press(screen.getByText('UCSC'));
    await fireEvent.changeText(screen.getByLabelText('Degree Programme'), 'Computer Science');
    await fireEvent.changeText(screen.getByLabelText('Student Registration Number'), '2024CS999');
    await fireEvent.changeText(screen.getByLabelText('University Email Address'), email);
    await fireEvent.changeText(screen.getByLabelText('Password'), 'Secret123');
    await fireEvent.changeText(screen.getByLabelText('Confirm Password'), 'Secret123');
    await fireEvent.press(screen.getByRole('checkbox'));
  }

  it('shows a message for every required field', async () => {
    await renderWithProviders(<Register />);
    await fireEvent.press(screen.getByText('Register'));

    expect(await screen.findByText('Enter your full name')).toBeTruthy();
    expect(screen.getByText('Select your gender')).toBeTruthy();
    // The placeholder and the error share this text.
    expect(screen.getAllByText('Select your faculty')).toHaveLength(2);
    expect(screen.getByText('Enter your degree programme')).toBeTruthy();
    expect(screen.getByText('Enter your registration number')).toBeTruthy();
    expect(screen.getByText('Enter a valid email address')).toBeTruthy();
    expect(screen.getByText('Use 8 to 30 characters')).toBeTruthy();
    expect(screen.getByText('Accept the Terms and Conditions to continue')).toBeTruthy();
  });

  it('accepts University of Colombo addresses only', async () => {
    await renderWithProviders(<Register />);
    await fillValidForm('amal@gmail.com');
    await fireEvent.press(screen.getByText('Register'));
    expect(
      await screen.findByText('Use your University of Colombo email (ending in .cmb.ac.lk)'),
    ).toBeTruthy();
  });

  it('checks that the passwords match', async () => {
    await renderWithProviders(<Register />);
    await fillValidForm();
    await fireEvent.changeText(screen.getByLabelText('Confirm Password'), 'different1');
    await fireEvent.press(screen.getByText('Register'));
    expect(await screen.findByText('Passwords do not match')).toBeTruthy();
  });

  it("follows Asgardeo's password policy", async () => {
    await renderWithProviders(<Register />);
    await fillValidForm();
    // Long enough, but no uppercase letter or number.
    await fireEvent.changeText(screen.getByLabelText('Password'), 'lowercaseonly');
    await fireEvent.changeText(screen.getByLabelText('Confirm Password'), 'lowercaseonly');
    expect(screen.getByLabelText('8 to 30 characters: met')).toBeTruthy();
    expect(screen.getByLabelText('At least 1 number: not met')).toBeTruthy();
    await fireEvent.press(screen.getByText('Register'));
    expect(await screen.findByText('Add at least 1 number')).toBeTruthy();
  });

  it('asks for the faculty name when Other is picked', async () => {
    await renderWithProviders(<Register />);
    await fillValidForm();
    await fireEvent.press(screen.getByLabelText('Faculty'));
    // "Other" is also a gender option; the faculty one is in the sheet, rendered last.
    const options = screen.getAllByText('Other');
    await fireEvent.press(options[options.length - 1]!);
    await fireEvent.press(screen.getByText('Register'));
    expect(await screen.findByText('Enter your faculty')).toBeTruthy();
  });

  it('Verify checks the address and says where the link will go', async () => {
    await renderWithProviders(<Register />);
    await fireEvent.changeText(
      screen.getByLabelText('University Email Address'),
      ' 2024CS999@stu.ucsc.cmb.ac.lk ',
    );
    await fireEvent.press(screen.getByText('Verify'));
    expect(
      await screen.findByText(/send the verification link to 2024cs999@stu\.ucsc\.cmb\.ac\.lk/),
    ).toBeTruthy();
  });

  it('shows the API error under the email when the address is already registered', async () => {
    await renderWithProviders(<Register />);
    await fillValidForm('2023cs041@stu.ucsc.cmb.ac.lk'); // Nimal, an approved student
    await fireEvent.press(screen.getByText('Register'));
    expect(await screen.findByText('This email is already registered.')).toBeTruthy();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('registers and opens "Check your email"', async () => {
    await renderWithProviders(<Register />);
    await fillValidForm();
    await fireEvent.press(screen.getByText('Register'));
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith({
        pathname: '/check-email',
        params: { email: '2024cs999@stu.ucsc.cmb.ac.lk' },
      }),
    );
  });
});
