import Globe from 'lucide-react-native/icons/globe';

import { DetailRow } from '../../layout/components/DetailRow.component';
import type { DueTimeZoneDetailProps } from '../due.domain';
import { DetailIcon } from './DetailIcon.component';

export function TimeZoneDetail({ openProps, timeZoneText }: DueTimeZoneDetailProps) {
  return (
    <DetailRow
      {...openProps}
      label="Time zone"
      value={timeZoneText}
      icon={<DetailIcon icon={Globe} />}
    />
  );
}
