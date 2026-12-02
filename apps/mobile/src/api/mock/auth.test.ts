import { ACCOUNT_BLOCK_CODES, type RegisterInput } from '@lostfind/shared';
import { mockControls } from './controls';
import { mockClient as api } from './index';
import { expectApiError, resetMock } from './testUtils';

const validRegistration: RegisterInput = {
  fullName: 'Amaya Perera',
  gender: 'FEMALE',
  faculty: 'UCSC',
  degreeProgramme: 'B.Sc. in Computer Science',
  registrationNo: '2025/CS/001',
  email: '2025cs001@stu.ucsc.cmb.ac.lk',
  password: 'Secret123',
  confirmPassword: 'Secret123',
  termsAccepted: true,
};

const credentials = { email: '2024cs001@stu.ucsc.cmb.ac.lk', password: 'secret123' };

describe('mock auth and account states', () => {
  beforeEach(() => resetMock('STUDENT'));

  it.each(ACCOUNT_BLOCK_CODES)('me.get throws %s for that account state', async (code) => {
    mockControls.set({ accountState: code });
    await api.auth.signIn(credentials);
    const error = await expectApiError(api.me.get());
    expect(error.status).toBe(403);
    expect(error.code).toBe(code);
  });

  it('blocks other calls until the account is approved', async () => {
    mockControls.set({ accountState: 'PENDING_APPROVAL' });
    const error = await expectApiError(api.posts.list({ type: 'FOUND' }));
    expect(error.code).toBe('PENDING_APPROVAL');
  });

  it('returns the user once approved', async () => {
    await api.auth.signIn(credentials);
    const me = await api.me.get();
    expect(me.fullName).toBe('Nimal Fernando');
    expect(me.status).toBe('APPROVED');
  });

  it('fails with 401 after sign-out and clears the token', async () => {
    await api.auth.signOut();
    expect(await api.auth.getAccessToken()).toBeNull();
    expect((await expectApiError(api.me.get())).status).toBe(401);
  });

  it.each(['INVALID_CREDENTIALS', 'EMAIL_NOT_VERIFIED', 'ACCOUNT_LOCKED'] as const)(
    'signIn fails with %s when Asgardeo would refuse it',
    async (code) => {
      await api.auth.signOut();
      mockControls.set({ signInRefusal: code });
      const error = await expectApiError(api.auth.signIn(credentials));
      expect(error.code).toBe(code);
      expect(await api.auth.getAccessToken()).toBeNull();
    },
  );

  it('signIn rejects an empty password before asking Asgardeo', async () => {
    const error = await expectApiError(api.auth.signIn({ ...credentials, password: '' }));
    expect(error.code).toBe('VALIDATION');
  });

  it('resendVerification resolves for an unknown email', async () => {
    await expect(api.auth.resendVerification('nobody@stu.cmb.ac.lk')).resolves.toBeUndefined();
  });

  it('register rejects a non-university email', async () => {
    const error = await expectApiError(
      api.auth.register({ ...validRegistration, email: 'amaya@gmail.com' }),
    );
    expect(error.status).toBe(400);
    expect(error.fieldErrors).toHaveProperty('email');
  });

  it('register rejects mismatched passwords', async () => {
    const error = await expectApiError(
      api.auth.register({ ...validRegistration, confirmPassword: 'different1' }),
    );
    expect(error.fieldErrors).toHaveProperty('confirmPassword');
  });

  it('register refuses an email that is already registered', async () => {
    await api.auth.register(validRegistration);
    const error = await expectApiError(api.auth.register(validRegistration));
    expect(error.status).toBe(409);
  });
});
