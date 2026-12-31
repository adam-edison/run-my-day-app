import {
  type MusicPlayerActor,
  toRunMusicEvents,
  toSleepMusicEvents,
} from '@run-my-day/core/music-player';
import { useEffect, useRef } from 'react';

import { useGoingRuns, useSleepPhase } from '../../routine-run/hooks/use-routine-run.hook';

export function useRunMusic(actor: MusicPlayerActor): void {
  const goingRuns = useGoingRuns();
  const sleepPhase = useSleepPhase();
  const lastRuns = useRef(goingRuns);
  const lastSleepPhase = useRef(sleepPhase);

  useEffect(() => {
    const events = toSleepMusicEvents(lastSleepPhase.current, sleepPhase);
    lastSleepPhase.current = sleepPhase;
    events.forEach(event => actor.send(event));
  }, [sleepPhase, actor]);

  useEffect(() => {
    const events = toRunMusicEvents(lastRuns.current, goingRuns);
    lastRuns.current = goingRuns;
    events.forEach(event => actor.send(event));
  }, [goingRuns, actor]);
}
