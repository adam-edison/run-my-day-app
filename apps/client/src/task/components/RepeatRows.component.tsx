import ArrowRightToLine from 'lucide-react-native/icons/arrow-right-to-line';
import Check from 'lucide-react-native/icons/check';
import Repeat from 'lucide-react-native/icons/repeat';

import { DetailRow } from '../../layout/components/DetailRow.component';
import type { RepeatRowsProps } from '../due.domain';
import { DetailIcon } from './DetailIcon.component';

export function RepeatRows({
  repeatProps,
  endsProps,
  repeatText,
  repeatEndText,
  lastDoneText,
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
      {repeatEndText !== '' && (
        <DetailRow
          {...endsProps}
          label="Ends"
          value={repeatEndText}
          icon={<DetailIcon icon={ArrowRightToLine} />}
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
    </>
  );
}
