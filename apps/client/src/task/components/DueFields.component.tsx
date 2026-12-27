import { useState } from 'react';

import type { DueDialogOpener, DueDialogPart, DueFieldsProps } from '../due.domain';
import { useDueDialog } from '../hooks/use-due-dialog.hook';
import { DueDialog } from './DueDialog.component';
import { DueRow } from './DueRow.component';
import { RepeatRows } from './RepeatRows.component';

export function DueFields({
  due,
  details,
  isCompleted,
  isSlidingIn,
  repeat,
  dueError,
  canEdit,
  calendarSettings,
  onChangeDue,
}: DueFieldsProps) {
  const dialog = useDueDialog({ due, repeat, calendarSettings, onChangeDue });
  const [openedPart, setOpenedPart] = useState<DueDialogPart>('date');

  const isEndsGone = openedPart === 'ends' && details.repeatEndText === '';
  const focusedPart = isEndsGone ? 'repeat' : openedPart;
  const opener = { focusedPart, setOpenedPart, dialog, canEdit };

  return (
    <>
      <DueRow
        openProps={toOpenProps('date', opener)}
        dueText={details.dueText}
        isOptional={due.isOptional}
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
      <RepeatRows
        repeatProps={toOpenProps('repeat', opener)}
        endsProps={toOpenProps('ends', opener)}
        repeatText={details.repeatText}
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
