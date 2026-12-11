import type { Task } from '@run-my-day/core/task';
import {
  addStepDraft,
  createTaskEditorMachine,
  deleteStepDraft,
  moveStepDraft,
  renameStepDraft,
  type StepDraft,
  type TaskEditorState,
  toStepDrafts,
} from '@run-my-day/core/task-editor';
import { useMachine } from '@xstate/react';
import { useEffect, useRef, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { StepChanger } from '../task.domain';

export function useTaskEditor(id: string, onDone: () => void) {
  const [title, setTitle] = useState('');
  const [steps, setSteps] = useState<StepDraft[]>([]);
  const [isLastStepKept, setIsLastStepKept] = useState(false);
  const addedStepCount = useRef(0);

  const { taskApi } = useAppClients();
  const [machine] = useState(() =>
    createTaskEditorMachine(
      taskApi,
      {
        fillTask: (task: Task) => {
          const drafts = toStepDrafts(task.steps);
          setTitle(task.title);
          setSteps(drafts);
        },
      },
      { id }
    )
  );
  const [snapshot, send, actor] = useMachine(machine);
  const phase = snapshot.value;
  const { titleError, stepsError, rejection, unconfirmedChange } = snapshot.context;
  const state: TaskEditorState = {
    phase,
    title,
    steps,
    titleError,
    stepsError,
    rejection,
    unconfirmedChange,
  };

  useEffect(() => {
    if (phase === 'done') {
      onDone();
    }
  }, [phase, onDone]);

  const stepChanger: StepChanger = { actor, send, setSteps, setIsLastStepKept };

  return {
    state,
    isLastStepKept,
    retryLoad(): void {
      send({ type: 'retried' });
    },
    changeTitle(value: string): void {
      const current = actor.getSnapshot();

      if (current.value === 'ready') {
        setTitle(value);
        send({ type: 'titleChanged' });
      }
    },
    addStep(): void {
      addedStepCount.current += 1;
      const key = `new-${addedStepCount.current}`;
      changeSteps(stepChanger, current => addStepDraft(current, key));
    },
    renameStep(key: string, value: string): void {
      changeSteps(stepChanger, current => renameStepDraft(current, key, value));
    },
    moveStep(key: string, toIndex: number): void {
      changeSteps(stepChanger, current => moveStepDraft(current, key, toIndex));
    },
    deleteStep(key: string): void {
      const deletion = deleteStepDraft(steps, key);

      if (deletion.type === 'deleted') {
        changeSteps(stepChanger, () => deletion.steps);
      } else {
        setIsLastStepKept(true);
      }
    },
    saveTask(): void {
      send({ type: 'submitted', title, steps });
    },
    requestDelete(): void {
      send({ type: 'deleteRequested' });
    },
    cancelDelete(): void {
      send({ type: 'deleteCanceled' });
    },
    confirmDelete(): void {
      send({ type: 'deleteConfirmed' });
    },
  };
}

function changeSteps(
  { actor, send, setSteps, setIsLastStepKept }: StepChanger,
  change: (current: StepDraft[]) => StepDraft[]
): void {
  if (actor.getSnapshot().value === 'ready') {
    setSteps(change);
    setIsLastStepKept(false);
    send({ type: 'stepsChanged' });
  }
}
