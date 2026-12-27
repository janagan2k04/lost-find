import { mockControls } from './controls';
import { MOCK_SIGN_IN_CODE, mockClient as api } from './index';
import { expectApiError, resetMock } from './testUtils';

const email = '2023cs041@stu.ucsc.cmb.ac.lk';

describe('mock sign-in', () => {
  beforeEach(async () => {
    resetMock('STUDENT');
    await api.auth.signOut();
  });

  it('signs in with a university email and the code', async () => {
    const challenge = await api.auth.startSignIn({ email });
    expect(await api.auth.getAccessToken()).toBeNull(); // not signed in until the code is checked
    await api.auth.confirmSignIn(challenge, { code: MOCK_SIGN_IN_CODE });
    expect((await api.me.get()).fullName).toBe('Nimal Fernando');
  });

  it('rejects an address outside the university', async () => {
    const error = await expectApiError(api.auth.startSignIn({ email: 'amaya@gmail.com' }));
    expect(error.status).toBe(400);
    expect(error.fieldErrors).toHaveProperty('email');
  });

  it('refuses a wrong code', async () => {
    const challenge = await api.auth.startSignIn({ email });
    const error = await expectApiError(api.auth.confirmSignIn(challenge, { code: '000000' }));
    expect(error.code).toBe('INVALID_CODE');
    expect(await api.auth.getAccessToken()).toBeNull();
  });

  it('can stand in for a locked account', async () => {
    mockControls.set({ signInRefusal: 'ACCOUNT_LOCKED' });
    const challenge = await api.auth.startSignIn({ email });
    const error = await expectApiError(
      api.auth.confirmSignIn(challenge, { code: MOCK_SIGN_IN_CODE }),
    );
    expect(error.code).toBe('ACCOUNT_LOCKED');
  });

  it('answers 401 to every other call when signed out', async () => {
    expect((await expectApiError(api.me.get())).status).toBe(401);
    expect((await expectApiError(api.posts.list({ type: 'FOUND' }))).status).toBe(401);
  });
});
