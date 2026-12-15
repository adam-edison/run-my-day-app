import { dueDraftSchema, toDueText } from '@run-my-day/core/task';
import Calendar from 'lucide-react-native/icons/calendar';
import Repeat from 'lucide-react-native/icons/repeat';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import { useDueDialog } from '../hooks/use-due-dialog.hook';
import type { DueChipProps } from '../quick-add.domain';
import { DueDialog } from './DueDialog.component';
import { QuickAddChip } from './QuickAddChip.component';

export function DueChip({ due, repeat, canChoose, calendarSettings, onChangeDue }: DueChipProps) {
  const colors = useThemeColors();
  const dialog = useDueDialog({
    due,
    repeat,
    calendarSettings,
    onChangeDue: (nextDue, _timing, nextRepeat) => onChangeDue(nextDue, nextRepeat ?? null),
  });
  const parsedDue = dueDraftSchema.safeParse(due).data ?? null;
  const dueText =
    parsedDue === null
      ? undefined
      : toDueText({ due: parsedDue, calendarToday: calendarSettings.today });
  const Icon = repeat === null ? Calendar : Repeat;
  const iconColor = parsedDue === null ? colors.mutedForeground : colors.accentForeground;

  return (
    <>
      <QuickAddChip
        label="Date"
        leading={<Icon size={15} color={iconColor} strokeWidth={iconStrokeWidth} aria-hidden />}
        text={dueText ?? 'Date'}
        isChosen={parsedDue !== null}
        canChoose={canChoose}
        onPress={dialog.open}
      />
      {dialog.isOpen && <DueDialog {...dialog.dialogProps} canEdit={canChoose} />}
    </>
  );
}
