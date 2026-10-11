import { ApiError, type ApiArea, type ApiClient } from '../types';

/**
 * The real API client. Every area is a stub until its backend phase:
 * auth / me / faculties / notifications / admin in B0–B1, posts / uploads in B2–B3.
 * Each stub method rejects with 501 NOT_IMPLEMENTED, so a screen switched to http
 * too early fails loudly instead of silently.
 */
function notImplemented<A extends ApiArea>(area: A): ApiClient[A] {
  return new Proxy({} as ApiClient[A], {
    get: (_target, method) => () =>
      Promise.reject(
        new ApiError(
          501,
          'NOT_IMPLEMENTED',
          `http client: ${area}.${String(method)} is not built yet`,
        ),
      ),
  });
}

export const httpClient: ApiClient = {
  auth: notImplemented('auth'),
  me: notImplemented('me'),
  faculties: notImplemented('faculties'),
  posts: notImplemented('posts'),
  uploads: notImplemented('uploads'),
  notifications: notImplemented('notifications'),
  admin: notImplemented('admin'),
};
