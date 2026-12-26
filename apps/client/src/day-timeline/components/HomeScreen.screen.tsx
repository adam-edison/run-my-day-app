import { toHomeDay } from '@run-my-day/core/day-timeline';

import { useDayTimeline } from '../hooks/use-day-timeline.hook';
import { DayLoadMessage } from './DayLoadMessage.component';
import { HomeCards } from './HomeCards.component';
import { RunNowCard } from './RunNowCard.component';

export function HomeScreen() {
  const { input, isRunGoing, hasFailed, retry } = useDayTimeline();

  if (input === null) {
    return (
      <>
        {isRunGoing && <RunNowCard />}
        <DayLoadMessage hasFailed={hasFailed} onRetry={retry} />
      </>
    );
  }

  return <HomeCards day={toHomeDay(input)} isRunGoing={isRunGoing} />;
}
