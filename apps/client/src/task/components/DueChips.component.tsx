import { dueDraftSchema, toDueChipText, toDueHere, toRepeatChipText } from '@run-my-day/core/task';
import Calendar from 'lucide-react-native/icons/calendar';
import RepeatIcon from 'lucide-react-native/icons/repeat';
import { useState } from 'react';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import { useDueDialog } from '../hooks/use-due-dialog.hook';
import type { DueDialogPart } from '../due.domain';
import type { DueChipsProps } from '../quick-add.domain';
import { DueDialog } from './DueDialog.component';
import { QuickAddChip } from './QuickAddChip.component';

export function DueChips({ due, repeat, canChoose, calendarSettings, onChangeDue }: DueChipsProps) {
  const colors = useThemeColors();
  const [focusedPart, setFocusedPart] = useState<DueDialogPart>('date');
  const dialog = useDueDialog({
    due,
    repeat,
    calendarSettings,
    onChangeDue: (nextDue, _timing, nextRepeat) => onChangeDue(nextDue, nextRepeat ?? null),
  });
  const parsedDue = dueDraftSchema.safeParse(due).data ?? null;
  const { moment, today } = calendarSettings;
  const dueText =
    parsedDue === null ? 'Date' : toDueChipText({ due: toDueHere(parsedDue, moment), today });
  const iconProps = {
    size: 17,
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
          setFocusedPart('date');
          dialog.open();
        }}
      />
      <QuickAddChip
        label="Repeat"
        leading={<RepeatIcon {...iconProps} />}
        text={repeat === null ? 'Repeat' : toRepeatChipText(repeat)}
        isChosen={repeat !== null}
        canChoose={canChoose}
        onPress={() => {
          setFocusedPart('repeat');
          dialog.open();
        }}
      />
      {dialog.isOpen && (
        <DueDialog {...dialog.dialogProps} focusedPart={focusedPart} canEdit={canChoose} />
      )}
    </>
  );
}
