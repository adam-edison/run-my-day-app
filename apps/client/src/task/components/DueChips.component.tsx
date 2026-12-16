import { dueDraftSchema, toDueChipText, toRepeatChipText } from '@run-my-day/core/task';
import Calendar from 'lucide-react-native/icons/calendar';
import RepeatIcon from 'lucide-react-native/icons/repeat';
import { useState } from 'react';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import { useDueDialog } from '../hooks/use-due-dialog.hook';
import type { DueChipsProps } from '../quick-add.domain';
import { REPEAT_NEEDS_DATE_REASON } from '../task.messages';
import { DueDialog } from './DueDialog.component';
import { QuickAddChip } from './QuickAddChip.component';

export function DueChips({ due, repeat, canChoose, calendarSettings, onChangeDue }: DueChipsProps) {
  const colors = useThemeColors();
  const [isRepeatFocused, setRepeatFocused] = useState(false);
  const dialog = useDueDialog({
    due,
    repeat,
    calendarSettings,
    onChangeDue: (nextDue, _timing, nextRepeat) => onChangeDue(nextDue, nextRepeat ?? null),
  });
  const parsedDue = dueDraftSchema.safeParse(due).data ?? null;
  const dueText =
    parsedDue === null
      ? 'Date'
      : toDueChipText({ due: parsedDue, calendarToday: calendarSettings.today });
  const iconProps = {
    size: 15,
    color: colors.mutedForeground,
    strokeWidth: iconStrokeWidth,
    'aria-hidden': true,
  };

  return (
    <>
      <QuickAddChip
        label="Date"
        leading={<Calendar {...iconProps} />}
        text={dueText}
        isChosen={parsedDue !== null}
        canChoose={canChoose}
        onPress={() => {
          setRepeatFocused(false);
          dialog.open();
        }}
      />
      <QuickAddChip
        label="Repeat"
        leading={<RepeatIcon {...iconProps} />}
        text={repeat === null ? 'Repeat' : toRepeatChipText(repeat)}
        isChosen={repeat !== null}
        canChoose={canChoose && parsedDue !== null}
        disabledReason={parsedDue === null ? REPEAT_NEEDS_DATE_REASON : undefined}
        onPress={() => {
          setRepeatFocused(true);
          dialog.open();
        }}
      />
      {dialog.isOpen && (
        <DueDialog {...dialog.dialogProps} isRepeatFocused={isRepeatFocused} canEdit={canChoose} />
      )}
    </>
  );
}
