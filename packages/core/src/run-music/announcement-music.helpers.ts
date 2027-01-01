import type {
  AnnouncementMusicSettings,
  ChosenAnnouncementMusic,
} from './announcement-music.domain';

export const defaultAnnouncementMusic: ChosenAnnouncementMusic = {
  announcementMusic: 'lower',
  loweredMusicPercent: 40,
  rewindsMusic: false,
};

export function toChosenAnnouncementMusic({
  announcementMusic = defaultAnnouncementMusic.announcementMusic,
  loweredMusicPercent = defaultAnnouncementMusic.loweredMusicPercent,
  rewindsMusic = defaultAnnouncementMusic.rewindsMusic,
}: AnnouncementMusicSettings): ChosenAnnouncementMusic {
  return { announcementMusic, loweredMusicPercent, rewindsMusic };
}

export function toAnnouncementMusicSettings({
  announcementMusic,
  loweredMusicPercent,
  rewindsMusic,
}: AnnouncementMusicSettings): AnnouncementMusicSettings {
  return { announcementMusic, loweredMusicPercent, rewindsMusic };
}
