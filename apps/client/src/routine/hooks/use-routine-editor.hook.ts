import { toLastRunText } from '@run-my-day/core/routine';
import {
  createRoutineEditorMachine,
  type EntryContent,
  type RoutineDraft,
  toMatchingEntries,
  toRoutineEditorState,
} from '@run-my-day/core/routine-editor';
import { toTaskListItems } from '@run-my-day/core/task-screen';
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
import { useAddFieldText } from '../../form/hooks/use-add-field-text.hook';
import { useRecordedRefusal } from '../../device-data/hooks/use-recorded-refusal.hook';
import { useBlockedLeave } from '../../navigation/hooks/use-blocked-leave.hook';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import type { EntryActions, EntryItem } from '../routine.domain';
import { isRoutineEditorRejection } from '../routine.messages';

export function useRoutineEditor(id: string, onDone: () => void) {
  const { routineApi, taskApi, dayAndTimeApi, deviceTimeZone, clock, ids } = useAppClients();
  const draftKey = useAddressKey('routine-draft');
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
  const state = toRoutineEditorState(snapshot);
  const isOpen = snapshot.matches('open');
  const showRefusal = useCallback(
    (refusal: string) => {
      if (isRoutineEditorRejection(refusal)) {
        send({ type: 'saveRefused', rejection: refusal });
      }
    },
    [send]
  );
  useRecordedRefusal(id, isOpen, showRefusal);
  const { draft } = snapshot.context;
  useKeepOnExpiry(draftKey, isOpen && state.saveStatus !== 'saved' ? draft : null);
  useKeepOnExpiry(taskTitleKey, taskTitle || null);
  useRestoreKeptInput<RoutineDraft>(draftKey, isOpen, kept =>
    send({ type: 'draftRestored', draft: kept })
  );
  const leaveActions = useBlockedLeave({
    isLeaveBlocked: state.isLeaveBlocked,
    isDone: state.phase === 'done',
    onDone,
    send,
  });
  const taskItems = toTaskListItems({
    tasks: state.entries.flatMap(entry => ('task' in entry ? [entry.task] : [])),
    dayAndTimeHistory: state.dayAndTimeHistory,
    deviceTimeZone: deviceTimeZone.readTimeZone(),
    now: clock.now().toISOString(),
  });
  const entryItems = state.entries.flatMap((entry): EntryItem[] => {
    if ('routine' in entry) {
      return [{ entry, routine: entry.routine }];
    }

    const task = taskItems.find(item => item.id === entry.task.id);
    return task === undefined ? [] : [{ entry, task }];
  });
  const { tasks, routines } = state;
  const lastRunAt = routines.find(routine => routine.id === id)?.lastRunAt ?? null;
  const lastRunText = toLastRunText(lastRunAt, {
    dayAndTimeHistory: state.dayAndTimeHistory,
    deviceTimeZone: deviceTimeZone.readTimeZone(),
    now: clock.now().toISOString(),
  });
  const matches = toMatchingEntries({ tasks, routines, text: taskTitle });
  const undoControls: UndoControls = {
    canUndo: state.canUndo,
    canRedo: state.canRedo,
    onUndo: () => send({ type: 'undoRequested' }),
    onRedo: () => send({ type: 'redoRequested' }),
  };
  const entryActions: EntryActions = {
    moveEntry: (key: string, toIndex: number) => send({ type: 'entryMoved', key, toIndex }),
    startSelecting: () => send({ type: 'selectStarted' }),
    stopSelecting: () => send({ type: 'selectEnded' }),
    toggleEntry: (key: string) => send({ type: 'entryToggled', key }),
    selectAll: () => send({ type: 'allSelected' }),
    selectNone: () => send({ type: 'noneSelected' }),
    removeSelected: () => send({ type: 'selectedRemoved' }),
  };

  return {
    ...leaveActions,
    state,
    entryItems,
    lastRunText,
    taskTitle,
    matches,
    entryActions,
    isPickerOpen: isPickerOpen && !state.isArchived,
    openPicker(): void {
      send({ type: 'selectEnded' });
      setPickerOpen(true);
    },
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
      send(
        'task' in content
          ? { type: 'taskChosen', task: content.task }
          : { type: 'routineChosen', routine: content.routine }
      );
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
