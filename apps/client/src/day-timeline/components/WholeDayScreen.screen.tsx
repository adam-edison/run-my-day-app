import { toDayPage } from '@run-my-day/core/day-timeline';
import { useState } from 'react';

import { useDayTimeline } from '../hooks/use-day-timeline.hook';
import { BackButton } from '../../navigation/components/BackButton.component';
import { DayLoadMessage } from './DayLoadMessage.component';
import { WholeDay } from './WholeDay.component';

export function WholeDayScreen() {
  const [daysFromToday, setDaysFromToday] = useState(0);
  const { input, hasFailed, retry } = useDayTimeline(daysFromToday);

  if (input === null) {
    return (
      <>
        <BackButton />
        <DayLoadMessage hasFailed={hasFailed} onRetry={retry} />
      </>
    );
  }

  return (
    <WholeDay
      page={toDayPage(input)}
      isToday={daysFromToday === 0}
      onRetry={retry}
      onMove={days => setDaysFromToday(shown => shown + days)}
    />
  );
}
