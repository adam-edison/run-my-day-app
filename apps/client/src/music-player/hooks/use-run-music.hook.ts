import {
  type MusicPlayerActor,
  type RunMoment,
  toRunMusicEvents,
} from '@run-my-day/core/music-player';
import { useEffect, useRef } from 'react';

import { useRunningRoutine } from '../../routine-run/hooks/use-routine-run.hook';

export function useRunMusic(actor: MusicPlayerActor): void {
  const { state } = useRunningRoutine(false);
  const { routineId, phase } = state;
  const lastMoment = useRef<RunMoment>({ routineId, phase });

  useEffect(() => {
    const moment = { routineId, phase };
    const events = toRunMusicEvents(lastMoment.current, moment);
    lastMoment.current = moment;
    events.forEach(event => actor.send(event));
  }, [routineId, phase, actor]);
}
