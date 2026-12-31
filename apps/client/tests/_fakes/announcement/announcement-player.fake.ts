import type { AnnouncementVolumes } from '@run-my-day/core/announcement';

import type {
  AnnouncementPlayerInterface,
  PlayerPlan,
  TryableSound,
} from '../../../src/announcement/announcement.domain';
import type { ChosenSound } from '../../../src/announcement/default-sound.domain';

export class AnnouncementPlayerFake implements AnnouncementPlayerInterface {
  defaultSoundMilliseconds = 500;
  plan: PlayerPlan = { sounds: [], nextTexts: [], isRunGoing: false };
  canVibrate = false;
  reloadCount = 0;
  volumes: AnnouncementVolumes = { voice: 100, defaultSound: 100 };
  readonly triedSounds: TryableSound[] = [];

  follow(plan: PlayerPlan): void {
    this.plan = plan;
  }

  changeDefaultSound({ milliseconds }: ChosenSound): void {
    this.defaultSoundMilliseconds = milliseconds;
  }

  changeVolumes(volumes: AnnouncementVolumes): void {
    this.volumes = volumes;
  }

  tryOut(sound: TryableSound): void {
    this.triedSounds.push(sound);
  }

  reloadFiles(): void {
    this.reloadCount += 1;
  }

  readTexts(): string[] {
    return this.plan.sounds.flatMap(({ sound }) => ('text' in sound ? [sound.text] : []));
  }
}
