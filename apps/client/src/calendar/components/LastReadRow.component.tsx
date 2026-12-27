import Timer from 'lucide-react-native/icons/timer';

import { IconSettingRow } from '../../layout/components/IconSettingRow.component';
import type { LastReadRowProps } from '../calendar.domain';
import { useCalendarLastReadText } from '../hooks/use-calendar-last-read-text.hook';

export function LastReadRow({ lastReadAt }: LastReadRowProps) {
  const text = useCalendarLastReadText(lastReadAt);
  return <IconSettingRow icon={Timer} label="Last read" value={text} />;
}
