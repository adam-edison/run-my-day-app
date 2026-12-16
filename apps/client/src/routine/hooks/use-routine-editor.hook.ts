import {
  createRoutineEditorMachine,
  type EntryContent,
  type RoutineDraft,
  toMatchingRoutines,
  toMatchingTasks,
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
import { useBlockedLeave } from '../../navigation/hooks/use-blocked-leave.hook';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import type { EntryActions, EntryItem } from '../routine.domain';

export function useRoutineEditor(id: string, onDone: () => void) {
  const { routineApi, taskApi, dayAndTimeApi, deviceTimeZone, clock, ids } = useAppClients();
  const draftKey = useAddressKey('routine-draft');
  const taskTitleKey = useAddressKey('routine-task-title');
  const [taskTitle, setTaskTitle] = useState(useKeptInput<string>(taskTitleKey) ?? '');
  const [machine] = useState(() =>
    createRoutineEditorMachine(
      { routineApi, taskApi, dayAndTimeApi },
      { createKey: () => ids.createId(), clearTaskTitle: () => setTaskTitle('') },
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
  const matches: EntryContent[] = [
    ...toMatchingTasks(state.tasks, taskTitle).map(task => ({ task })),
    ...toMatchingRoutines(state.routines, id, taskTitle).map(routine => ({ routine })),
  ];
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
    matches,
    entryActions,
    retryLoad: () => send({ type: 'retried' }),
    changeName: (name: string) => send({ type: 'nameChanged', name }),
    changeTaskTitle(title: string): void {
      setTaskTitle(title);
      send({ type: 'taskTitleChanged' });
    },
    chooseEntry: (content: EntryContent) =>
      send(
        'task' in content
          ? { type: 'taskChosen', task: content.task }
          : { type: 'routineChosen', routine: content.routine }
      ),
    submitTaskTitle: () => send({ type: 'newTaskRequested', title: taskTitle }),
  };
}
