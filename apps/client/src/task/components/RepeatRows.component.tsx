import ArrowRightToLine from 'lucide-react-native/icons/arrow-right-to-line';
import CalendarClock from 'lucide-react-native/icons/calendar-clock';
import CalendarX from 'lucide-react-native/icons/calendar-x';
import Check from 'lucide-react-native/icons/check';
import Plus from 'lucide-react-native/icons/plus';
import Repeat from 'lucide-react-native/icons/repeat';

import { DetailRow } from '../../layout/components/DetailRow.component';
import type { RepeatRowsProps } from '../due.domain';
import { DetailIcon } from './DetailIcon.component';

export function RepeatRows({
  repeatProps,
  missedProps,
  endsProps,
  extraProps,
  hasExtraCompletions,
  repeatText,
  missedText,
  repeatEndText,
  lastDoneText,
  postponedText,
}: RepeatRowsProps) {
  const isEmpty = repeatText === '';

  return (
    <>
      <DetailRow
        {...repeatProps}
        label="Repeat"
        value={isEmpty ? "Doesn't repeat" : repeatText}
        icon={<DetailIcon icon={Repeat} />}
        isEmpty={isEmpty}
      />
      {missedText !== '' && (
        <DetailRow
          {...missedProps}
          label="If missed"
          value={missedText}
          icon={<DetailIcon icon={CalendarX} />}
        />
      )}
      {repeatEndText !== '' && (
        <DetailRow
          {...endsProps}
          label="Ends"
          value={repeatEndText}
          icon={<DetailIcon icon={ArrowRightToLine} />}
        />
      )}
      {hasExtraCompletions && (
        <DetailRow
          {...extraProps}
          label="Extra completions"
          isLabelWide
          value="On"
          icon={<DetailIcon icon={Plus} />}
        />
      )}
      {lastDoneText !== '' && (
        <DetailRow
          label="Last done"
          value={lastDoneText}
          icon={<DetailIcon icon={Check} />}
          isEmpty
        />
      )}
      {postponedText !== '' && (
        <DetailRow
          label="Postponed"
          value={postponedText}
          icon={<DetailIcon icon={CalendarClock} />}
          isEmpty
        />
      )}
    </>
  );
}
