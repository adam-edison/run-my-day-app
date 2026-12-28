import { type MusicPlayerActor, toRunMusicEvents } from '@run-my-day/core/music-player';
import { useEffect, useRef } from 'react';

import { useGoingRuns } from '../../routine-run/hooks/use-routine-run.hook';

export function useRunMusic(actor: MusicPlayerActor): void {
  const goingRuns = useGoingRuns();
  const lastRuns = useRef(goingRuns);

  useEffect(() => {
    const events = toRunMusicEvents(lastRuns.current, goingRuns);
    lastRuns.current = goingRuns;
    events.forEach(event => actor.send(event));
  }, [goingRuns, actor]);
}
