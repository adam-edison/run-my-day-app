import { toDayPage } from '@run-my-day/core/day-timeline';
import { useState } from 'react';

import { useDayTimeline } from '../hooks/use-day-timeline.hook';
import { BackButton } from '../../navigation/components/BackButton.component';
import { DayLoadMessage } from './DayLoadMessage.component';
import { WholeDay } from './WholeDay.component';

export function WholeDayScreen() {
  const { input, hasFailed, retry } = useDayTimeline();
  const [daysFromToday, setDaysFromToday] = useState(0);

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
      page={toDayPage({ ...input, daysFromToday })}
      onMove={days => setDaysFromToday(shown => shown + days)}
    />
  );
}
