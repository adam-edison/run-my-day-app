import type {
  AnnouncementPlayerInterface,
  PlayerPlan,
} from '../../../src/announcement/announcement.domain';

export class AnnouncementPlayerFake implements AnnouncementPlayerInterface {
  readonly defaultSoundMilliseconds = 500;
  plan: PlayerPlan = { sounds: [], nextTexts: [], isRunGoing: false };

  follow(plan: PlayerPlan): void {
    this.plan = plan;
  }

  readTexts(): string[] {
    return this.plan.sounds.map(({ text }) => text);
  }
}
