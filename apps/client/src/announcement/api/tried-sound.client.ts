import type { AudioMoment, TriedSound } from '../announcement.domain';
import type { TryableSound } from '../default-sound.domain';
import { LATEST_SOUND_MILLISECONDS } from './player-sound.helpers';

export class TriedSoundClient {
  private tried: TriedSound | null = null;

  press(sound: TryableSound, moment: AudioMoment): void {
    const busySince = this.readBusySince(moment);
    this.tried?.source?.stop();
    const pressedAt = moment.now;
    const busyUntil = pressedAt + LATEST_SOUND_MILLISECONDS;
    const place = { source: null, startsAt: 0, endsAt: 0 };
    this.tried = { sound, pressedAt, busySince, busyUntil, ...place };
  }

  readBusySince({ now }: AudioMoment): number {
    return this.tried !== null && now <= this.tried.busyUntil ? this.tried.busySince : now;
  }

  isAhead({ now, currentTime }: AudioMoment): boolean {
    return this.listSounds().some(({ source, pressedAt, endsAt }) =>
      source === null ? pressedAt + LATEST_SOUND_MILLISECONDS >= now : endsAt > currentTime
    );
  }

  listSounds(): TriedSound[] {
    return this.tried === null ? [] : [this.tried];
  }

  listWaiting(moment: AudioMoment): TriedSound[] {
    return this.isAhead(moment) ? this.listSounds().filter(({ source }) => source === null) : [];
  }
}
