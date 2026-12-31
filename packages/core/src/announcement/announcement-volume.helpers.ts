import { type AnnouncementVolumes, announcementVolumesSchema } from './announcement-volume.domain';

export function toAnnouncementVolumes(
  saved: { voice: unknown; defaultSound: unknown } | undefined
): AnnouncementVolumes {
  return announcementVolumesSchema.parse(saved ?? {});
}
