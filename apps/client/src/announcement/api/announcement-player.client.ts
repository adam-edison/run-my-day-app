import type { AnnouncementPlayerInterface, PlayerClients } from '../announcement.domain';
import { DEFAULT_SOUND_MILLISECONDS } from '../default-sound';

export class AnnouncementPlayerClient implements AnnouncementPlayerInterface {
  readonly defaultSoundMilliseconds = DEFAULT_SOUND_MILLISECONDS;

  constructor(_clients: PlayerClients) {}

  follow(): void {
    return undefined;
  }
}
