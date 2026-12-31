import {
  type AnnouncementSettings,
  announcementSettingsSchema,
} from './announcement-settings.domain';

export function toAnnouncementSettings(
  saved: { announcesFreeTime: unknown } | undefined
): AnnouncementSettings {
  return announcementSettingsSchema.parse({ announcesFreeTime: saved?.announcesFreeTime });
}
