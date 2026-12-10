import {
  adminUserSchema,
  markNotificationsReadSchema,
  meSchema,
  notificationSchema,
  page,
  pendingRegistrationPageSchema,
  registrationListQuerySchema,
  updateMeSchema,
  userListQuerySchema,
} from '@lostfind/shared';
import { z } from 'zod';
import { ApiError, type ApiArea, type ApiClient } from '../types';
import { httpAuth } from './auth';
import { request } from './request';

/**
 * The real API client. Areas are filled in as their server routes are built; the rest are
 * stubs that reject with 501 NOT_IMPLEMENTED, so a screen switched to http too early fails
 * loudly instead of silently.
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
  auth: httpAuth,
  me: {
    get: () => request('GET', '/me', { schema: meSchema }),
    update: (input) =>
      request('PATCH', '/me', { body: updateMeSchema.parse(input), schema: meSchema }),
  },
  faculties: {
    list: () => request('GET', '/faculties', { schema: z.array(z.string()) }),
  },
  posts: notImplemented('posts'),
  uploads: notImplemented('uploads'),
  notifications: {
    list: (cursor) =>
      request('GET', '/notifications', { query: { cursor }, schema: page(notificationSchema) }),
    markRead: (ids) =>
      request('POST', '/notifications/read', { body: markNotificationsReadSchema.parse({ ids }) }),
  },
  admin: {
    listRegistrations: (query) =>
      request('GET', '/admin/registrations', {
        query: registrationListQuerySchema.parse(query),
        schema: pendingRegistrationPageSchema,
      }),
    approve: (id) => request('POST', `/admin/registrations/${encodeURIComponent(id)}/approve`),
    reject: (id) => request('POST', `/admin/registrations/${encodeURIComponent(id)}/reject`),
    listUsers: (query) =>
      request('GET', '/admin/users', {
        query: userListQuerySchema.parse(query),
        schema: page(adminUserSchema),
      }),
    promote: (id) => request('POST', `/admin/users/${encodeURIComponent(id)}/promote`),
    revoke: (id) => request('POST', `/admin/users/${encodeURIComponent(id)}/revoke`),
  },
};
