import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { api } from '@/api';
import { db } from '@/api/mock/db';
import { resetMock } from '@/api/mock/testUtils';
import { CurrentUserContext } from '@/queries';
import { renderWithProviders } from '@/test/render';
import EditProfile from '@/app/(app)/profile/edit';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
}));

/** Edit Profile for someone who has just signed in for the first time. */
describe('Edit Profile', () => {
  beforeEach(() => {
    resetMock();
    jest.clearAllMocks();
    Object.assign(
      db.users.find((u) => u.id === 'u-nimal')!,
      {
        fullName: '2023cs041',
        gender: null,
        faculty: null,
        degreeProgramme: null,
        registrationNo: null,
      },
    );
  });

  async function open() {
    const me = await api.me.get();
    await renderWithProviders(
      <CurrentUserContext.Provider value={me}>
        <EditProfile />
      </CurrentUserContext.Provider>,
    );
  }

  it('can be saved with only a name', async () => {
    await open();
    await fireEvent.changeText(screen.getByLabelText('Full Name'), 'Nimal Fernando');
    await fireEvent.press(screen.getByText('Save Changes'));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(await api.me.get()).toMatchObject({
      fullName: 'Nimal Fernando',
      gender: null,
      faculty: null,
      registrationNo: null,
    });
  });

  it('saves the optional details and keeps the email locked', async () => {
    await open();
    expect(screen.getByLabelText('University Email Address').props.editable).toBe(false);
    await fireEvent.changeText(screen.getByLabelText('Student Registration Number'), '2023/CS/041');
    await fireEvent.press(screen.getByLabelText('Faculty'));
    await fireEvent.press(await screen.findByText('UCSC'));
    await fireEvent.press(screen.getByText('Save Changes'));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(await api.me.get()).toMatchObject({ faculty: 'UCSC', registrationNo: '2023/CS/041' });
  });
});
