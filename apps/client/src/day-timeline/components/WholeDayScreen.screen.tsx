import { toDayPage } from '@run-my-day/core/day-timeline';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { readMinute } from '../../clock/minute.helpers';
import { BackButton } from '../../navigation/components/BackButton.component';
import { useRefreshWhileShown } from '../../navigation/hooks/use-refresh-while-shown.hook';
import { useBlocksOnNow } from '../../routine-run/hooks/use-routine-run.hook';
import { useDayTimeline } from '../hooks/use-day-timeline.hook';
import { DayLoadMessage } from './DayLoadMessage.component';
import { WholeDay } from './WholeDay.component';

export function WholeDayScreen() {
  const { clock } = useAppClients();
  const [daysFromToday, setDaysFromToday] = useState(0);
  const { input, hasFailed, refresh, retry } = useDayTimeline(daysFromToday);
  const minute = readMinute(clock);
  const blocksOnNow = useBlocksOnNow(minute);
  useRefreshWhileShown(refresh);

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
      page={toDayPage({ ...input, blocksOnNow })}
      isToday={daysFromToday === 0}
      onRetry={retry}
      onMove={days => setDaysFromToday(shown => shown + days)}
    />
  );
}
