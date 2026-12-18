import { useEffect, useReducer } from 'react';

import type { ClockClientInterface, MinuteTimer } from '../clock.domain';

const MINUTE_MILLISECONDS = 60_000;

export function useMinuteRender(clock: ClockClientInterface): void {
  const [, render] = useReducer((count: number) => count + 1, 0);

  useEffect(() => {
    const minuteTimer: MinuteTimer = { timeout: undefined };
    renderAtNextMinute(clock, render, minuteTimer);
    return () => clearTimeout(minuteTimer.timeout);
  }, [clock]);
}

function renderAtNextMinute(
  clock: ClockClientInterface,
  render: () => void,
  minuteTimer: MinuteTimer
): void {
  const untilNextMinute = MINUTE_MILLISECONDS - (clock.now().getTime() % MINUTE_MILLISECONDS);
  minuteTimer.timeout = setTimeout(() => {
    render();
    renderAtNextMinute(clock, render, minuteTimer);
  }, untilNextMinute);
}
