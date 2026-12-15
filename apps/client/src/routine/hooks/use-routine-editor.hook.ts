import {
  createRoutineEditorMachine,
  toMatchingTasks,
  toRoutineEditorState,
} from '@run-my-day/core/routine-editor';
import type { Task } from '@run-my-day/core/task';
import { toTaskListItems } from '@run-my-day/core/task-screen';
import { useMachine } from '@xstate/react';
import { useCallback, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useBlockedLeave } from '../../navigation/hooks/use-blocked-leave.hook';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import type { EntryActions, EntryItem } from '../routine.domain';

export function useRoutineEditor(id: string, onDone: () => void) {
  const { routineApi, taskApi, dayAndTimeApi, deviceTimeZone, clock, ids } = useAppClients();
  const [taskTitle, setTaskTitle] = useState('');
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
      setTaskTitle(title);
      send({ type: 'taskTitleChanged' });
    },
    chooseTask: (task: Task) => send({ type: 'taskChosen', task }),
    submitTaskTitle: () => send({ type: 'newTaskRequested', title: taskTitle }),
  };
}
