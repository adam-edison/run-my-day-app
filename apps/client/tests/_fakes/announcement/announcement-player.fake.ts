import type {
  AnnouncementPlayerInterface,
  PlayerPlan,
} from '../../../src/announcement/announcement.domain';
import type { ChosenSound } from '../../../src/announcement/default-sound.domain';

export class AnnouncementPlayerFake implements AnnouncementPlayerInterface {
  defaultSoundMilliseconds = 500;
  plan: PlayerPlan = { sounds: [], nextTexts: [], isRunGoing: false };
  volume = 100;
  canVibrate = false;
  reloadCount = 0;
  readonly triedSounds: Parameters<AnnouncementPlayerInterface['tryOut']>[0][] = [];

  follow(plan: PlayerPlan): void {
    this.plan = plan;
  }

  changeDefaultSound({ milliseconds }: ChosenSound, volume: number): void {
    this.defaultSoundMilliseconds = milliseconds;
    this.volume = volume;
  }

  tryOut(sound: Parameters<AnnouncementPlayerInterface['tryOut']>[0]): void {
    this.triedSounds.push(sound);
  }

  reloadFiles(): void {
    this.reloadCount += 1;
  }

  readTexts(): string[] {
    return this.plan.sounds.flatMap(({ sound }) => ('text' in sound ? [sound.text] : []));
  }
}
