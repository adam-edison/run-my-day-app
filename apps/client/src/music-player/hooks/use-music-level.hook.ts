import type { RunQueues } from '@run-my-day/core/announcement';
import type { MusicPlayerActor } from '@run-my-day/core/music-player';
import {
  type MusicMoment,
  toMusicChangeAt,
  toMusicMoment,
  toRewindMilliseconds,
} from '@run-my-day/core/run-music';
import { type ContextType, useContext, useEffect, useRef, useState } from 'react';

import { FollowedSoundsContext } from '../../announcement/announcement.context';
import { useAppClients } from '../../app.context';

const MILLISECONDS_PER_SECOND = 1000;

export function useMusicLevel(actor: MusicPlayerActor): void {
  const { clock, musicSound } = useAppClients();
  const followed = useContext(FollowedSoundsContext);
  const [changedAt, setChangedAt] = useState(0);
  const lastVoice = useRef<MusicMoment['voice']>(null);

  useEffect(() => {
    const now = clock.now().getTime();
    const { queues, musicChangesAt } = toSoundsDuringMusic(followed);
    const reachedAt = Math.max(now, changedAt);
    const moment = toMusicMoment({ queues, musicChangesAt }, reachedAt);
    const { levelPercent, voice, changesAt } = moment;
    const before = lastVoice.current;
    const isOtherVoice = voice?.key !== before?.key;
    lastVoice.current = voice;

    if (before !== null && isOtherVoice) {
      const rewind = toRewindMilliseconds(before, { queues, now: reachedAt });
      actor.send({ type: 'voiceEnded', rewindSeconds: rewind / MILLISECONDS_PER_SECOND });
    }

    if (voice !== null && isOtherVoice) {
      actor.send({ type: 'voiceStarted', music: voice.announcementMusic });
    }

    musicSound.setLevel(levelPercent);

    if (changesAt === null) {
      return;
    }

    const timer = setTimeout(() => setChangedAt(changesAt), changesAt - now);
    return () => clearTimeout(timer);
  }, [followed, changedAt, actor, clock, musicSound]);
}

function toSoundsDuringMusic(followed: ContextType<typeof FollowedSoundsContext>) {
  if (followed === null) {
    const queues: RunQueues = new Map();
    return { queues, musicChangesAt: Number.POSITIVE_INFINITY };
  }

  const { queues, snapshot } = followed;
  return { queues, musicChangesAt: toMusicChangeAt(snapshot) };
}
