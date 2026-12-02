import { changePasswordSchema, type ChangePasswordInput } from '@lostfind/shared';
import { ApiError } from '../types';
import { asgardeoUrls } from './config';
import { getAccessToken } from './session';

/**
 * Change Password through Asgardeo's Self Password Update API, with the signed-in user's own
 * access token. Asgardeo checks the current password and the password policy; the passwords
 * never go to our API.
 */
export async function changePassword(input: ChangePasswordInput): Promise<void> {
  const { currentPassword, newPassword } = changePasswordSchema.parse(input);
  const token = await getAccessToken();
  if (!token) throw new ApiError(401, 'UNAUTHENTICATED', 'Please sign in again.');

  let response: Response;
  try {
    response = await fetch(asgardeoUrls().changePassword, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'You are offline.');
  }
  if (response.ok) return;

  const body = (await response.json().catch(() => ({}))) as {
    code?: string;
    description?: string;
  };
  if (body.code === 'PWD-10001') {
    throw new ApiError(400, 'VALIDATION', 'Please check the highlighted fields.', {
      currentPassword: 'Your current password is incorrect',
    });
  }
  if (response.status === 400) {
    // The password policy (or password history) refused the new password.
    throw new ApiError(400, 'VALIDATION', 'Please check the highlighted fields.', {
      newPassword: body.description ?? 'This password is not allowed. Try a different one.',
    });
  }
  if (response.status === 401) {
    throw new ApiError(401, 'UNAUTHENTICATED', 'Your session has ended. Please sign in again.');
  }
  if (response.status === 403) {
    // A session started before this permission was requested at sign-in doesn't carry it.
    throw new ApiError(
      403,
      'FORBIDDEN',
      'Please log out and sign in again, then change your password.',
    );
  }
  throw new ApiError(response.status, 'SERVER_ERROR', 'Could not change your password.');
}
