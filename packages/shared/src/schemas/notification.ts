import { z } from 'zod';
import { NOTIFICATION_TYPES } from '../enums';
import { dateTimeSchema, idSchema } from './common';

/** One row on the Notifications tab (notifications.svg). */
export const notificationSchema = z.object({
  id: idSchema,
  type: z.enum(NOTIFICATION_TYPES),
  title: z.string(),
  body: z.string(),
  readAt: dateTimeSchema.nullable(), // null → unread (red dot on the tab)
  createdAt: dateTimeSchema,
});

/** Body of `POST /notifications/read`. */
export const markNotificationsReadSchema = z.object({ ids: z.array(idSchema).min(1) });

export type Notification = z.infer<typeof notificationSchema>;
export type MarkNotificationsReadInput = z.infer<typeof markNotificationsReadSchema>;
