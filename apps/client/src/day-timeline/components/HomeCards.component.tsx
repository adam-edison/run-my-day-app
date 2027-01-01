import { useContext } from 'react';

import { PageMessage } from '../../layout/components/PageMessage.component';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { CaptureContext } from '../../navigation/capture.context';
import type { HomeCardsProps } from '../day-timeline.domain';
import { NextCard } from './NextCard.component';
import { NowCard } from './NowCard.component';
import { RunNowCard } from './RunNowCard.component';
import { WholeDayLink } from './WholeDayLink.component';

export function HomeCards({ day, isRunGoing }: HomeCardsProps) {
  const openCapture = useContext(CaptureContext);
  useScreenTitleNote({ text: day.dateText, place: 'beside' });

  if (day.isEmpty) {
    const addAction = { title: 'Add a block', onPress: () => openCapture('block') };
    return <PageMessage kind="empty" message="Nothing is planned today." addAction={addAction} />;
  }

  return (
    <>
      {isRunGoing ? <RunNowCard /> : <NowCard {...day.now} />}
      {day.next !== null && <NextCard next={day.next} />}
      <WholeDayLink />
    </>
  );
}
