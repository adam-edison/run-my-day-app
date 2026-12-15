import {
  createRoutineEditorMachine,
  toMatchingTasks,
  toRoutineEditorState,
} from '@run-my-day/core/routine-editor';
import type { Task } from '@run-my-day/core/task';
import { moveStepDraft } from '@run-my-day/core/task-editor';
import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { useBlockedLeave } from '../../navigation/hooks/use-blocked-leave.hook';
import type { EntryActions } from '../routine.domain';

const SUGGESTION_LIMIT = 5;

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
  const [snapshot, send, actor] = useMachine(machine);
  const state = toRoutineEditorState(snapshot);
  const matches = toMatchingTasks(state.tasks, taskTitle);
  const leaveActions = useBlockedLeave({
    isLeaveBlocked: state.isLeaveBlocked,
    isDone: state.phase === 'done',
    onDone,
    send,
  });
  const entryActions: EntryActions = {
    moveEntry(key: string, toIndex: number): void {
      const { entries } = actor.getSnapshot().context.draft;
      const moved = moveStepDraft(entries, key, toIndex);
      send({ type: 'entriesChanged', entries: moved });
    },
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
    matchingTasks: matches.slice(0, SUGGESTION_LIMIT),
    entryActions,
    retryLoad: () => send({ type: 'retried' }),
    changeName: (name: string) => send({ type: 'nameChanged', name }),
    changeTaskTitle: setTaskTitle,
    chooseTask: (task: Task) => send({ type: 'taskChosen', task }),
    submitTaskTitle: () => send({ type: 'newTaskRequested', title: taskTitle }),
  };
}
