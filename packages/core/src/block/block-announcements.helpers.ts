import { isAnnouncementOn } from '../task/announcement-setting.helpers';
import type { BlockAnnouncements, ChosenBlockAnnouncements } from './block.domain';

const DEFAULT_WARNING_SECONDS = 300;

export function toBlockAnnouncements({
  announcesStart,
  announcesOverbooked,
  announcesWarning,
  announcesEnd,
  warningSeconds = DEFAULT_WARNING_SECONDS,
}: BlockAnnouncements): ChosenBlockAnnouncements {
  return {
    announcesStart: isAnnouncementOn(announcesStart),
    announcesOverbooked: isAnnouncementOn(announcesOverbooked),
    announcesWarning: isAnnouncementOn(announcesWarning),
    announcesEnd: isAnnouncementOn(announcesEnd),
    warningSeconds,
  };
}
