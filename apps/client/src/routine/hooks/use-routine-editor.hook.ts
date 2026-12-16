import {
  createRoutineEditorMachine,
  type RoutineDraft,
  toMatchingTasks,
  toRoutineEditorState,
} from '@run-my-day/core/routine-editor';
import type { Task } from '@run-my-day/core/task';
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
import { useAddFieldText } from '../../form/hooks/use-add-field-text.hook';
import { useBlockedLeave } from '../../navigation/hooks/use-blocked-leave.hook';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import type { EntryActions, EntryItem } from '../routine.domain';

export function useRoutineEditor(id: string, onDone: () => void) {
  const { routineApi, taskApi, dayAndTimeApi, deviceTimeZone, clock, ids } = useAppClients();
  const draftKey = useAddressKey('routine-draft');
  const taskTitleKey = useAddressKey('routine-task-title');
  const titleField = useAddFieldText(useKeptInput<string>(taskTitleKey) ?? '');
  const taskTitle = titleField.text;
  const [machine] = useState(() =>
    createRoutineEditorMachine(
      { routineApi, taskApi, dayAndTimeApi },
      { createKey: () => ids.createId(), clearTaskTitle: titleField.clearSubmittedText },
      { id }
    )
  );
  const [snapshot, send] = useMachine(machine);
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refresh);
  const state = toRoutineEditorState(snapshot);
  const isOpen = snapshot.matches('open');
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
    tasks: state.entries.map(entry => entry.task),
    dayAndTimeHistory: state.dayAndTimeHistory,
    deviceTimeZone: deviceTimeZone.readTimeZone(),
    now: clock.now().toISOString(),
  });
  const entryItems: EntryItem[] = state.entries.flatMap((entry, index) => {
    const task = taskItems[index];
    return task === undefined ? [] : [{ entry, task }];
  });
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
    taskTitle,
    matchingTasks: toMatchingTasks(state.tasks, taskTitle),
    entryActions,
    retryLoad: () => send({ type: 'retried' }),
    changeName: (name: string) => send({ type: 'nameChanged', name }),
    changeTaskTitle(title: string): void {
      titleField.setText(title);
      send({ type: 'taskTitleChanged' });
    },
    chooseTask(task: Task): void {
      titleField.submitText();
      send({ type: 'taskChosen', task });
    },
    submitTaskTitle: () => send({ type: 'newTaskRequested', title: titleField.submitText() }),
  };
}
