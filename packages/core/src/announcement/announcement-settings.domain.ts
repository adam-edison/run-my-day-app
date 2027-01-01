import { z } from 'zod';

import { changeIdShape } from '../change/change-id.domain';

export const announcementSettingsSchema = z.strictObject({
  announcesFreeTime: z.boolean().catch(true),
});

export const saveAnnouncementSettingsRequestSchema = z.strictObject({
  announcesFreeTime: z.boolean(),
  ...changeIdShape,
});

export type AnnouncementSettings = z.infer<typeof announcementSettingsSchema>;

export type SaveAnnouncementSettingsRequest = z.infer<typeof saveAnnouncementSettingsRequestSchema>;
