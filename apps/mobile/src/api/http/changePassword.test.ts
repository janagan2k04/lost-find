import { ApiError } from '../types';
import { changePassword } from './changePassword';

jest.mock('./config', () => ({
  asgardeoUrls: () => ({
    changePassword: 'https://asgardeo.test/api/users/v1/me/change-password',
  }),
}));

jest.mock('./session', () => ({ getAccessToken: async () => 'access-1' }));

const json = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const fetchMock = jest.fn<Promise<Response>, [string, RequestInit]>();
globalThis.fetch = fetchMock as unknown as typeof fetch;

const input = {
  currentPassword: 'Old-pass1',
  newPassword: 'New-pass2',
  confirmPassword: 'New-pass2',
};

const failure = (status: number, body: unknown) => {
  fetchMock.mockResolvedValueOnce(json(status, body));
  return changePassword(input).catch((e: unknown) => e as ApiError);
};

beforeEach(() => fetchMock.mockReset());

describe('changePassword', () => {
  it("sends both passwords to Asgardeo with the user's own token", async () => {
    fetchMock.mockResolvedValueOnce(json(204));
    await expect(changePassword(input)).resolves.toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://asgardeo.test/api/users/v1/me/change-password');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer access-1');
    // Only what Asgardeo expects: the confirm box stays in the app.
    expect(JSON.parse(String(init.body))).toEqual({
      currentPassword: 'Old-pass1',
      newPassword: 'New-pass2',
    });
  });

  it('puts a wrong current password under that field', async () => {
    const error = await failure(400, { code: 'PWD-10001', message: 'Invalid current password' });
    expect(error).toMatchObject({
      code: 'VALIDATION',
      fieldErrors: { currentPassword: 'Your current password is incorrect' },
    });
  });

  it("puts the policy's refusal under the new password", async () => {
    const error = await failure(400, {
      code: 'PWD-10003',
      description: 'The minimum length of password should be 8.',
    });
    expect(error).toMatchObject({
      fieldErrors: { newPassword: 'The minimum length of password should be 8.' },
    });
  });

  it('asks for a fresh sign-in when the session lacks the permission', async () => {
    const error = await failure(403, { code: '403', message: 'Forbidden' });
    expect(error).toMatchObject({ code: 'FORBIDDEN' });
  });

  it('checks the form before calling Asgardeo', async () => {
    await expect(
      changePassword({ ...input, newPassword: 'weak', confirmPassword: 'weak' }),
    ).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
