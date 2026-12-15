import {
  createRoutineEditorMachine,
  toMatchingTasks,
  toRoutineEditorState,
} from '@run-my-day/core/routine-editor';
import type { Task } from '@run-my-day/core/task';
import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { useBlockedLeave } from '../../navigation/hooks/use-blocked-leave.hook';
import type { EntryActions } from '../routine.domain';

export function useRoutineEditor(id: string, onDone: () => void) {
  const { routineApi, taskApi, ids } = useAppClients();
  const [taskTitle, setTaskTitle] = useState('');
  const [machine] = useState(() =>
    createRoutineEditorMachine(
      { routineApi, taskApi },
      { createKey: () => ids.createId(), clearTaskTitle: () => setTaskTitle('') },
      { id }
    )
  );
  const [snapshot, send] = useMachine(machine);
  const state = toRoutineEditorState(snapshot);
  const leaveActions = useBlockedLeave({
    isLeaveBlocked: state.isLeaveBlocked,
    isDone: state.phase === 'done',
    onDone,
    send,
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
