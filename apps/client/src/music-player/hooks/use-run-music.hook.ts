import { toStartsEndAt } from '@run-my-day/core/announcement';
import type { MusicPlayerActor } from '@run-my-day/core/music-player';
import { isSameRunMusic, type RunMusic, toRunMusic } from '@run-my-day/core/run-music';
import { useContext, useEffect, useRef, useState } from 'react';

import { FollowedSoundsContext } from '../../announcement/announcement.context';
import { useAppClients } from '../../app.context';
import { useSleepPhase } from '../../routine-run/hooks/use-routine-run.hook';

export function useRunMusic(actor: MusicPlayerActor): void {
  const { clock } = useAppClients();
  const followed = useContext(FollowedSoundsContext);
  const sleepPhase = useSleepPhase();
  const lastSleepPhase = useRef(sleepPhase);
  const lastRun = useRef<RunMusic | null>(null);
  const [heardStartsUntil, setHeardStartsUntil] = useState(0);

  useEffect(() => {
    if (lastSleepPhase.current === 'off' && sleepPhase === 'on') {
      actor.send({ type: 'sleepStarted' });
    }

    lastSleepPhase.current = sleepPhase;
  }, [sleepPhase, actor]);

  useEffect(() => {
    if (followed?.snapshot.matches('closed')) {
      lastRun.current = null;
      return;
    }

    if (!followed?.snapshot.matches({ open: 'settled' })) {
      return;
    }

    const now = clock.now().getTime();
    const startsEndAt = toStartsEndAt(followed.queues, now);
    const isWaiting = startsEndAt > Math.max(now, heardStartsUntil);
    const run = toRunMusic(followed.snapshot, isWaiting);

    if (lastRun.current === null || !isSameRunMusic(lastRun.current, run)) {
      lastRun.current = run;
      actor.send({ type: 'runMusicChanged', run });
    }

    if (!isWaiting) {
      return;
    }

    const timer = setTimeout(() => setHeardStartsUntil(startsEndAt), startsEndAt - now);
    return () => clearTimeout(timer);
  }, [followed, heardStartsUntil, actor, clock]);
}
