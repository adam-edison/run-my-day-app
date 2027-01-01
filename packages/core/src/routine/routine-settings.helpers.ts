import { toAnnouncementMusicSettings } from '../run-music/announcement-music.helpers';
import type { RoutineSettings } from './routine.domain';

export function toRoutineSettings(settings: RoutineSettings): RoutineSettings {
  const { announcesStart, announcesEnd, music } = settings;
  return { announcesStart, announcesEnd, music, ...toAnnouncementMusicSettings(settings) };
}

export function withChangedSettings(
  before: RoutineSettings,
  changed: RoutineSettings
): RoutineSettings {
  const { announcesStart = before.announcesStart, announcesEnd = before.announcesEnd } = changed;
  const { music = before.music, announcementMusic = before.announcementMusic } = changed;
  const { loweredMusicPercent = before.loweredMusicPercent } = changed;
  const { rewindsMusic = before.rewindsMusic } = changed;
  const announcementSettings = { announcementMusic, loweredMusicPercent, rewindsMusic };
  return { announcesStart, announcesEnd, music, ...announcementSettings };
}
