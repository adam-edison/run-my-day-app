import { toDueCalendarSettings } from '@run-my-day/core/due-dialog';
import { createTaskCaptureMachine, type TaskCaptureState } from '@run-my-day/core/task-capture';
import { useMachine } from '@xstate/react';
import { router } from 'expo-router';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { useNewTaskDraft } from './use-new-task-draft.hook';

const CAPTURE_DRAFT_KEY = 'capture-draft';

export function useTaskCapture(onCaptured: () => void) {
  const { taskApi, dayAndTimeApi, deviceTimeZone, clock } = useAppClients();
  const [machine] = useState(() =>
    createTaskCaptureMachine(taskApi, dayAndTimeApi, {
      closeCapture: onCaptured,
    })
  );
  const [snapshot, send] = useMachine(machine);
  const newTask = useNewTaskDraft(CAPTURE_DRAFT_KEY, () => send({ type: 'draftChanged' }));

  const { titleError, dueError, saveRejection } = snapshot.context;
  const state: TaskCaptureState = {
    phase: snapshot.value,
    draft: newTask.draft,
    titleError,
    dueError,
    saveRejection,
  };

  return {
    state,
    newTask,
    calendarSettings: toDueCalendarSettings({
      dayAndTimeHistory: snapshot.context.dayAndTimeHistory,
      deviceTimeZone: deviceTimeZone.readTimeZone(),
      now: clock.now().toISOString(),
    }),
    submitTask(): void {
      send({ type: 'submitted', draft: newTask.submit() });
    },
    openTasks(): void {
      onCaptured();
      router.navigate('/tasks');
    },
  };
}
