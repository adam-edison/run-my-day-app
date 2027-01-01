import type { AnnouncementPlayerInterface, PlayerClients } from '../announcement.domain';
import type { ChosenSound } from '../default-sound.domain';
import { firstDefaultSound } from '../default-sound.helpers';

export class AnnouncementPlayerClient implements AnnouncementPlayerInterface {
  readonly canVibrate = false;
  defaultSoundMilliseconds = firstDefaultSound.milliseconds;

  constructor(_clients: PlayerClients) {}

  follow(): void {
    return undefined;
  }

  changeDefaultSound({ milliseconds }: ChosenSound): void {
    this.defaultSoundMilliseconds = milliseconds;
  }

  changeVolumes(): void {
    return undefined;
  }

  tryOut(): void {
    return undefined;
  }

  reloadFiles(): void {
    return undefined;
  }
}
