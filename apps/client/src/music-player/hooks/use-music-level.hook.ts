import { toMusicChangeAt, toMusicMoment } from '@run-my-day/core/run-music';
import { useContext, useEffect, useState } from 'react';

import { FollowedSoundsContext } from '../../announcement/announcement.context';
import { useAppClients } from '../../app.context';

export function useMusicLevel(): void {
  const { clock, musicSound } = useAppClients();
  const followed = useContext(FollowedSoundsContext);
  const [changedAt, setChangedAt] = useState(0);

  useEffect(() => {
    const now = clock.now().getTime();
    const queues = followed?.queues ?? new Map();
    const musicChangesAt =
      followed === null ? Number.POSITIVE_INFINITY : toMusicChangeAt(followed.snapshot);
    const reachedAt = Math.max(now, changedAt);
    const { level, changesAt } = toMusicMoment({ queues, musicChangesAt }, reachedAt);
    musicSound.setLevel(level);

    if (changesAt === null) {
      return;
    }

    const timer = setTimeout(() => setChangedAt(changesAt), changesAt - now);
    return () => clearTimeout(timer);
  }, [followed, changedAt, clock, musicSound]);
}
