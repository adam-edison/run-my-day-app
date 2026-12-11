import type { ChosenTaskStatus, Task, TaskPriority, TaskStatus } from '@run-my-day/core/task';
import {
  addStepDraft,
  applyStepStatuses,
  changeStepEstimateDraft,
  changeStepLoopCountDraft,
  createTaskEditorMachine,
  deleteStepDraft,
  hasTaskChanges,
  moveStepDraft,
  pasteStepDrafts,
  renameStepDraft,
  type StepDraft,
  type TaskEditorState,
  toStepDrafts,
} from '@run-my-day/core/task-editor';
import { useMachine } from '@xstate/react';
import { useEffect, useRef, useState } from 'react';

import { useAppClients } from '../../app.context';

export function useTaskEditor(id: string, onDone: () => void) {
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState<TaskStatus>('ready');
  const [priority, setPriority] = useState<TaskPriority>('none');
  const [steps, setSteps] = useState<StepDraft[]>([]);
  const [savedTask, setSavedTask] = useState<Task | null>(null);
  const addedStepCount = useRef(0);

  const { taskApi } = useAppClients();
  const [machine] = useState(() =>
    createTaskEditorMachine(
      taskApi,
      {
        fillTask: (task: Task) => {
          const drafts = toStepDrafts(task.steps);
          setSavedTask(task);
          setTitle(task.title);
          setStatus(task.status);
          setPriority(task.priority);
          setSteps(drafts);
        },
        applyStepDone: (task: Task) => {
          setSavedTask(task);
          setSteps(drafts => applyStepStatuses(drafts, task.steps));
          setStatus(current => (task.status === 'done' ? 'done' : current));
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
    status,
    priority,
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

  const hasChanges =
    savedTask !== null && hasTaskChanges(savedTask, { title, status, priority, steps });

  return {
    state,
    hasChanges,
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
    changeStatus(value: ChosenTaskStatus): void {
      const current = actor.getSnapshot();

      if (current.value === 'ready') {
        setStatus(value);
        send({ type: 'statusChanged' });
      }
    },
    changePriority(value: TaskPriority): void {
      const current = actor.getSnapshot();

      if (current.value === 'ready') {
        setPriority(value);
        send({ type: 'priorityChanged' });
      }
    },
    markStepDone(key: string, timeSpentSeconds: number | null): void {
      const step = steps.find(draft => draft.key === key);

      if (step?.id !== undefined) {
        send({ type: 'stepDoneConfirmed', stepId: step.id, timeSpentSeconds });
      }
    },
    addStep(): void {
      const current = actor.getSnapshot();

      if (current.value === 'ready') {
        addedStepCount.current += 1;
        const added = addStepDraft(steps, `new-${addedStepCount.current}`);
        setSteps(added);
        send({ type: 'stepsChanged' });
      }
    },
    renameStep(key: string, value: string): void {
      const current = actor.getSnapshot();

      if (current.value === 'ready') {
        const renamed = renameStepDraft(steps, key, value);
        setSteps(renamed);
        send({ type: 'stepsChanged' });
      }
    },
    changeStepEstimate(key: string, estimateSeconds: number): void {
      const current = actor.getSnapshot();

      if (current.value === 'ready') {
        const changed = changeStepEstimateDraft(steps, key, estimateSeconds);
        setSteps(changed);
        send({ type: 'stepsChanged' });
      }
    },
    changeStepLoopCount(key: string, loopCount: number): void {
      const current = actor.getSnapshot();

      if (current.value === 'ready') {
        const changed = changeStepLoopCountDraft(steps, key, loopCount);
        setSteps(changed);
        send({ type: 'stepsChanged' });
      }
    },
    moveStep(key: string, toIndex: number): void {
      const current = actor.getSnapshot();

      if (current.value === 'ready') {
        const moved = moveStepDraft(steps, key, toIndex);
        setSteps(moved);
        send({ type: 'stepsChanged' });
      }
    },
    pasteSteps(afterKey: string, copiedSteps: StepDraft[]): void {
      const current = actor.getSnapshot();

      if (current.value === 'ready') {
        const firstKeyNumber = addedStepCount.current + 1;
        addedStepCount.current += copiedSteps.length;
        const pasted = pasteStepDrafts(steps, {
          afterKey,
          copiedSteps,
          toKey: index => `new-${firstKeyNumber + index}`,
        });
        setSteps(pasted);
        send({ type: 'stepsChanged' });
      }
    },
    deleteStep(key: string): void {
      const current = actor.getSnapshot();
      const deletion = deleteStepDraft(steps, key);

      if (current.value === 'ready' && deletion.type === 'deleted') {
        setSteps(deletion.steps);
        send({ type: 'stepsChanged' });
      } else {
        send({ type: 'stepDeleteRefused' });
      }
    },
    saveTask(): void {
      send({ type: 'submitted', title, status, priority, steps });
    },
    requestLeave(hasCommentDraft: boolean): void {
      send({ type: 'leaveRequested', hasChanges: hasChanges || hasCommentDraft });
    },
    cancelLeave(): void {
      send({ type: 'leaveCanceled' });
    },
    discardChanges(): void {
      send({ type: 'changesDiscarded' });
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
