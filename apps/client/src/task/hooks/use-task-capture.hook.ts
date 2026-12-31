import { toDueCalendarSettings } from '@run-my-day/core/due-dialog';
import type { AfterAdd } from '@run-my-day/core/name-capture';
import { createTaskCaptureMachine } from '@run-my-day/core/task-capture';
import { useMachine } from '@xstate/react';
import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useMinuteRender } from '../../clock/hooks/use-minute-render.hook';
import type { TaskCaptureInput } from '../task.domain';
import { TASK_UNCONFIRMED_MESSAGE, toTaskSaveError } from '../task.messages';
import { useNewTaskDraft } from './use-new-task-draft.hook';

const CAPTURE_DRAFT_KEY = 'capture-draft';

export function useTaskCapture({
  isOpen,
  added,
  viewValues,
  onCaptured,
  onUnconfirmed,
}: TaskCaptureInput) {
  const { taskApi, dayAndTimeApi, deviceTimeZone, clock, ids } = useAppClients();
  useMinuteRender(clock);
  const [machine] = useState(() =>
    createTaskCaptureMachine(taskApi, dayAndTimeApi, {
      finishCapture: task => {
        newTask.discardAdded();
        added.show(task.name);
        onCaptured(task);
      },
      refreshTasks: onUnconfirmed,
    })
  );
  const [snapshot, send] = useMachine(machine);
  const newTask = useNewTaskDraft(CAPTURE_DRAFT_KEY, () => send({ type: 'draftChanged' }));
  const { dayAndTimeHistory, titleError, dueError, saveRejection, isSaveUnconfirmed } =
    snapshot.context;
  const draft = newTask.toDraft(viewValues);

  useEffect(() => {
    if (isOpen) {
      send({ type: 'opened' });
    }
  }, [isOpen, send]);

  return {
    draft,
    newTask,
    titleError,
    dueError,
    saveError: isSaveUnconfirmed ? TASK_UNCONFIRMED_MESSAGE : toTaskSaveError(saveRejection),
    isSaving: snapshot.matches({ save: 'saving' }),
    calendarSettings: toDueCalendarSettings({
      dayAndTimeHistory,
      deviceTimeZone: deviceTimeZone.readTimeZone(),
      now: clock.now().toISOString(),
    }),
    submitTask(afterAdd: AfterAdd): void {
      added.hide();
      newTask.markSubmitted();
      send({ type: 'submitted', draft, operationId: ids.createId(), afterAdd });
    },
  };
}
