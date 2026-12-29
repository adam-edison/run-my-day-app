import { toLastRunText } from '@run-my-day/core/routine';
import {
  createRoutineEditorMachine,
  type EntryContent,
  type KeptRoutineDraft,
  toMatchingEntries,
  toRoutineEditorState,
} from '@run-my-day/core/routine-editor';
import { useMachine } from '@xstate/react';
import { useCallback, useState } from 'react';

import { useAppClients } from '../../app.context';
import {
  useAddressKey,
  useKeepOnExpiry,
  useKeptInput,
  useRestoreKeptInput,
} from '../../authentication/hooks/use-kept-input.hook';
import type { UndoControls } from '../../form/editor.domain';
import { toEntryActions } from '../../form/entry-actions.helpers';
import { useAddFieldText } from '../../form/hooks/use-add-field-text.hook';
import { useSaveRefusal } from '../../device-data/hooks/use-save-refusal.hook';
import { useBlockedLeave } from '../../navigation/hooks/use-blocked-leave.hook';
import { useRefreshOnCapture } from '../../navigation/hooks/use-refresh-on-capture.hook';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import { isRoutineEditorRejection } from '../routine.messages';

export function useRoutineEditor(id: string, onDone: () => void) {
  const { routineApi, taskApi, dayAndTimeApi, deviceTimeZone, clock, ids } = useAppClients();
  const draftKey = useAddressKey('routine-changes');
  const taskTitleKey = useAddressKey('routine-task-title');
  const titleField = useAddFieldText(useKeptInput<string>(taskTitleKey) ?? '');
  const taskTitle = titleField.text;
  const [isPickerOpen, setPickerOpen] = useState(false);
  const [machine] = useState(() =>
    createRoutineEditorMachine(
      { routineApi, taskApi, dayAndTimeApi },
      {
        createKey: () => ids.createId(),
        clearTaskTitle: titleField.clearSubmittedText,
        readNow: () => clock.now().toISOString(),
        readDeviceTimeZone: () => deviceTimeZone.readTimeZone(),
      },
      { id }
    )
  );
  const [snapshot, send] = useMachine(machine);
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refresh);
  useRefreshOnCapture(refresh);
  const state = toRoutineEditorState(snapshot);
  const isOpen = snapshot.matches('open');
  useSaveRefusal({ itemId: id, isOpen, isRejection: isRoutineEditorRejection, send });
  const { draft, savedDraft } = snapshot.context;
  const unsaved = { saved: savedDraft, draft };
  useKeepOnExpiry(draftKey, isOpen && state.saveStatus !== 'saved' ? unsaved : null);
  useKeepOnExpiry(taskTitleKey, taskTitle || null);
  useRestoreKeptInput<KeptRoutineDraft>(draftKey, isOpen, kept =>
    send({ type: 'draftRestored', ...kept })
  );
  const leaveActions = useBlockedLeave({
    isLeaveBlocked: state.isLeaveBlocked,
    isDone: state.phase === 'done',
    onDone,
    send,
  });
  const { tasks, routines, views } = state;
  const lastRunAt = routines.find(routine => routine.id === id)?.lastRunAt ?? null;
  const lastRunText = toLastRunText(lastRunAt, {
    dayAndTimeHistory: state.dayAndTimeHistory,
    deviceTimeZone: deviceTimeZone.readTimeZone(),
    now: clock.now().toISOString(),
  });
  const matches = toMatchingEntries({ tasks, routines, views, text: taskTitle });
  const undoControls: UndoControls = {
    canUndo: state.canUndo,
    canRedo: state.canRedo,
    onUndo: () => send({ type: 'undoRequested' }),
    onRedo: () => send({ type: 'redoRequested' }),
  };
  const entryActions = toEntryActions(send);

  return {
    ...leaveActions,
    state,
    lastRunText,
    taskTitle,
    matches,
    entryActions,
    isPickerOpen: isPickerOpen && !state.isArchived,
    openPicker: () => setPickerOpen(true),
    closePicker: () => setPickerOpen(false),
    undoControls,
    retryLoad: () => send({ type: 'retried' }),
    changeName: (name: string) => send({ type: 'nameChanged', name }),
    changeTaskTitle(title: string): void {
      titleField.setText(title);
      send({ type: 'taskTitleChanged' });
    },
    chooseEntry(content: EntryContent): void {
      titleField.submitText();
      const choice = toEntryChoice(content);
      send(choice);
    },
    submitTaskTitle(): void {
      send({
        type: 'newTaskRequested',
        title: titleField.submitText(),
        operationId: ids.createId(),
      });
    },
    requestArchive: () => send({ type: 'archiveRequested' }),
    cancelArchive: () => send({ type: 'archiveCanceled' }),
    confirmArchive: () => send({ type: 'archiveConfirmed' }),
    restore: () => send({ type: 'restoreRequested' }),
  };
}

function toEntryChoice(content: EntryContent) {
  if ('task' in content) {
    return { type: 'taskChosen', task: content.task } as const;
  }

  return 'view' in content
    ? ({ type: 'viewChosen', view: content.view } as const)
    : ({ type: 'routineChosen', routine: content.routine } as const);
}
