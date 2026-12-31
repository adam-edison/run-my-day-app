import type { PlannedSound } from '@run-my-day/core/announcement';

import type { AudioMoment, QueuedSound } from '../announcement.domain';
import { isSameSound, LATEST_SOUND_MILLISECONDS, toQueuedSound } from './player-sound.helpers';

export class SoundQueueClient {
  private readonly queue = new Map<string, QueuedSound>();

  change(sounds: PlannedSound[], earliest: number): string[] {
    const entries = sounds.map(sound => [sound.key, sound] as const);
    const planned = new Map(entries);
    const changed = [...this.queue].filter(([key, { planned: before }]) => {
      const after = planned.get(key);
      return after === undefined || !isSameSound(before, after);
    });

    for (const [key, { source }] of changed) {
      source?.stop();
      this.queue.delete(key);
    }

    const added = sounds.filter(
      ({ key, startsAt }) => !this.queue.has(key) && startsAt >= earliest
    );
    added.map(toQueuedSound).forEach(queued => this.queue.set(queued.planned.key, queued));
    return [...changed.map(([key]) => key), ...added.map(({ key }) => key)];
  }

  takeBack(isTaken: (queued: QueuedSound) => boolean): void {
    for (const queued of this.queue.values()) {
      if (queued.source !== null && isTaken(queued)) {
        queued.source.stop();
        queued.source = null;
      }
    }
  }

  readListStart({ planned }: QueuedSound): number {
    const inList = this.listSounds().filter(({ listKey }) => listKey === planned.listKey);
    const starts = inList.map(sound => sound.planned.startsAt);
    return Math.min(...starts);
  }

  restoreSkipped(now: number): void {
    for (const queued of this.queue.values()) {
      queued.isSkipped &&= queued.planned.startsAt <= now;
    }
  }

  dropBefore(earliest: number): void {
    const late = this.listWaiting().filter(({ planned }) => planned.startsAt < earliest);
    late.forEach(({ planned }) => this.queue.delete(planned.key));
  }

  isAhead({ now, currentTime }: AudioMoment): boolean {
    const isPlaying = this.listSounds().some(
      ({ source, endsAt }) => source !== null && endsAt > currentTime
    );
    const isNext = this.listWaiting().some(
      ({ planned }) => planned.startsAt + LATEST_SOUND_MILLISECONDS > now
    );
    return isPlaying || isNext;
  }

  listSounds(): QueuedSound[] {
    return [...this.queue.values()];
  }

  listNext(currentTime: number, latest: number): PlannedSound[] {
    const next = this.listSounds().filter(
      ({ planned, source, startsAt }) =>
        planned.startsAt <= latest && (source === null || startsAt > currentTime)
    );
    return next.map(({ planned }) => planned);
  }

  listWaiting(): QueuedSound[] {
    const waiting = this.listSounds().filter(
      ({ source, isSkipped }) => source === null && !isSkipped
    );
    return waiting.sort((one, other) => one.planned.startsAt - other.planned.startsAt);
  }
}
