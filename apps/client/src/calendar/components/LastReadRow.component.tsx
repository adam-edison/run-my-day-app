import Timer from 'lucide-react-native/icons/timer';

import { IconSettingRow } from '../../layout/components/IconSettingRow.component';
import type { LastReadRowProps } from '../calendar.domain';
import { useCalendarLastReadText } from '../hooks/use-calendar-last-read-text.hook';

export function LastReadRow({ name, lastReadAt }: LastReadRowProps) {
  const text = useCalendarLastReadText(lastReadAt);
  const value = lastReadAt === null ? text : `Last read ${text}`;
  return <IconSettingRow icon={Timer} label={name} value={value} isValueWhole />;
}
