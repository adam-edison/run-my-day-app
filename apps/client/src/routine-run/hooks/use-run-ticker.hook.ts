import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { ClockClientInterface } from '../../clock/clock.domain';

const TICK_MILLISECONDS = 250;

export function useRunTicker(isTicking: boolean): number {
  const { clock } = useAppClients();
  const [now, setNow] = useState(() => readTime(clock));

  useEffect(() => {
    if (!isTicking) {
      return;
    }

    showTime(clock, setNow);
    const timer = setInterval(() => showTime(clock, setNow), TICK_MILLISECONDS);
    return () => clearInterval(timer);
  }, [clock, isTicking]);

  return now;
}

function readTime(clock: ClockClientInterface): number {
  const moment = clock.now();
  return moment.getTime();
}

function showTime(clock: ClockClientInterface, setNow: (time: number) => void): void {
  const time = readTime(clock);
  setNow(time);
}
