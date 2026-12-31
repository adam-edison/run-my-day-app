import { useState } from 'react';

import type { DueDialogOpener, DueDialogPart, DueFieldsProps } from '../due.domain';
import { useDueDialog } from '../hooks/use-due-dialog.hook';
import { DueDialog } from './DueDialog.component';
import { DueRow } from './DueRow.component';
import { RepeatRows } from './RepeatRows.component';
import { TimeZoneDetail } from './TimeZoneDetail.component';

export function DueFields({
  due,
  details,
  isCompleted,
  isSlidingIn,
  repeat,
  dueError,
  hasExtraCompletions,
  canEdit,
  calendarSettings,
  onChangeDue,
  onOpenSettings,
}: DueFieldsProps) {
  const dialog = useDueDialog({ due, repeat, calendarSettings, onChangeDue });
  const [openedPart, setOpenedPart] = useState<DueDialogPart>('date');

  const focusedPart = toFocusedPart(openedPart, details);
  const opener = { focusedPart, setOpenedPart, dialog, canEdit };

  return (
    <>
      <DueRow
        openProps={toOpenProps('date', opener)}
        dueText={details.dueText}
        isOverdue={details.isOverdue}
        isCompleted={isCompleted}
        isSlidingIn={isSlidingIn}
        errorMessage={dueError}
        onClear={() => {
          onChangeDue({ date: '', time: '', isOptional: false }, 'tapped');
          setOpenedPart('date');
          dialog.returnFocus();
        }}
      />
      {details.timeZoneText !== '' && (
        <TimeZoneDetail
          openProps={toOpenProps('timeZone', opener)}
          timeZoneText={details.timeZoneText}
        />
      )}
      <RepeatRows
        repeatProps={toOpenProps('repeat', opener)}
        missedProps={toOpenProps('missed', opener)}
        endsProps={toOpenProps('ends', opener)}
        extraProps={{ arrow: 'dialog', canPress: canEdit, onPress: onOpenSettings }}
        hasExtraCompletions={hasExtraCompletions}
        repeatText={details.repeatText}
        missedText={details.missedText}
        repeatEndText={details.repeatEndText}
        lastDoneText={details.lastDoneText}
        postponedText={details.postponedText}
      />
      {dialog.isOpen && (
        <DueDialog {...dialog.dialogProps} focusedPart={openedPart} canEdit={canEdit} />
      )}
    </>
  );
}

function toFocusedPart(
  openedPart: DueDialogPart,
  details: DueFieldsProps['details']
): DueDialogPart {
  if (openedPart === 'timeZone' && details.timeZoneText === '') {
    return 'date';
  }

  const isEndsGone = openedPart === 'ends' && details.repeatEndText === '';
  const isMissedGone = openedPart === 'missed' && details.missedText === '';
  return isEndsGone || isMissedGone ? 'repeat' : openedPart;
}

function toOpenProps(
  part: DueDialogPart,
  { focusedPart, setOpenedPart, dialog, canEdit }: DueDialogOpener
) {
  return {
    ref: focusedPart === part ? dialog.fieldRef : undefined,
    arrow: 'dialog' as const,
    canPress: canEdit,
    onPress: () => {
      setOpenedPart(part);
      dialog.open();
    },
  };
}
