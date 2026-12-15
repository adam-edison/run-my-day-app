import { createTaskCaptureMachine, type TaskCaptureState } from '@run-my-day/core/task-capture';
import { useMachine } from '@xstate/react';
import { router } from 'expo-router';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { useNewTaskDraft } from './use-new-task-draft.hook';

const CAPTURE_DRAFT_KEY = 'capture-draft';

export function useTaskCapture(onClose: () => void) {
  const { taskApi, dayAndTimeApi } = useAppClients();
  const [machine] = useState(() =>
    createTaskCaptureMachine(taskApi, dayAndTimeApi, {
      closeCapture: onClose,
      openTask: (id: string) => router.navigate({ pathname: '/tasks/[id]', params: { id } }),
    })
  );
  const [snapshot, send] = useMachine(machine);
  const newTask = useNewTaskDraft(CAPTURE_DRAFT_KEY, () => send({ type: 'draftChanged' }));

  const { titleError, dueError, saveRejection, dayAndTimeHistory } = snapshot.context;
  const state: TaskCaptureState = {
    phase: snapshot.value,
    draft: newTask.draft,
    titleError,
    dueError,
    saveRejection,
    dayAndTimeHistory,
  };

  return {
    state,
    newTask,
    submitTask(opensTask: boolean): void {
      send({ type: 'submitted', draft: newTask.draft, opensTask });
    },
    openTasks(): void {
      onClose();
      router.navigate('/tasks');
    },
  };
}
