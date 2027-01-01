import { z } from 'zod';

export const LARGEST_LOWERED_PERCENT = 100;

const announcementMusicSchema = z.enum(['lower', 'pause']);

export const announcementMusicFields = {
  announcementMusic: announcementMusicSchema.optional(),
  loweredMusicPercent: z.int().min(0).max(LARGEST_LOWERED_PERCENT).optional(),
  rewindsMusic: z.boolean().optional(),
};

export type AnnouncementMusic = z.infer<typeof announcementMusicSchema>;

export type AnnouncementMusicSettings = z.infer<z.ZodObject<typeof announcementMusicFields>>;

export interface ChosenAnnouncementMusic {
  announcementMusic: AnnouncementMusic;
  loweredMusicPercent: number;
  rewindsMusic: boolean;
}
