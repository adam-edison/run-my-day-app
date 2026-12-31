import type {
  AnnouncementPlayerInterface,
  PlayerPlan,
} from '../../../src/announcement/announcement.domain';
import type { ChosenSound } from '../../../src/announcement/default-sound.domain';

export class AnnouncementPlayerFake implements AnnouncementPlayerInterface {
  defaultSoundMilliseconds = 500;
  plan: PlayerPlan = { sounds: [], nextTexts: [], isRunGoing: false };
  volume = 100;
  readonly triedSounds: ChosenSound[] = [];

  follow(plan: PlayerPlan): void {
    this.plan = plan;
  }

  changeDefaultSound({ milliseconds }: ChosenSound, volume: number): void {
    this.defaultSoundMilliseconds = milliseconds;
    this.volume = volume;
  }

  tryOut(sound: ChosenSound): void {
    this.triedSounds.push(sound);
  }

  readTexts(): string[] {
    return this.plan.sounds.map(({ text }) => text);
  }
}
