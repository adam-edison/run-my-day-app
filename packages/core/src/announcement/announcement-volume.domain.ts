import { z } from 'zod';

export const LARGEST_VOLUME = 100;

const volumeSchema = z.int().min(0).max(LARGEST_VOLUME).catch(LARGEST_VOLUME);

export const announcementVolumesSchema = z.object({
  voice: volumeSchema,
  defaultSound: volumeSchema,
});

export type AnnouncementVolumes = z.infer<typeof announcementVolumesSchema>;
