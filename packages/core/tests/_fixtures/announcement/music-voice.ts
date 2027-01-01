import type { RunQueues, Voice } from '../../../src/announcement/announcement.domain';
import { toMusicMoment, toRewindMilliseconds } from '../../../src/run-music/run-music';

interface Listener {
  readQueues(): RunQueues;
}

export function readVoice(listener: Listener): Voice | null {
  const input = { queues: listener.readQueues(), musicChangesAt: Number.POSITIVE_INFINITY };
  return toMusicMoment(input, Date.now()).voice;
}

export function readRewind(listener: Listener, voice: Voice | null): number {
  if (voice === null) {
    throw new Error('The app did not speak');
  }

  return toRewindMilliseconds(voice, { queues: listener.readQueues(), now: Date.now() });
}
