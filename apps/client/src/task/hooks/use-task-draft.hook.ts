import {
  type DueDraft,
  emptyRepeatDraft,
  type RepeatDraft,
  type Task,
  type TaskPriority,
  type TaskStatus,
  toRepeatDraft,
} from '@run-my-day/core/task';
import {
  applyStepStatuses,
  keepUnsavedChange,
  type StepDraft,
  type TaskEditorEffects,
  toDueDraft,
  toStepDrafts,
} from '@run-my-day/core/task-editor';
import { useRef, useState } from 'react';

export function useTaskDraft() {
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState<TaskStatus>('ready');
  const [priority, setPriority] = useState<TaskPriority>('none');
  const [notes, setNotes] = useState('');
  const [steps, setSteps] = useState<StepDraft[]>([]);
  const [due, setDue] = useState<DueDraft>({ date: '', time: '' });
  const [repeat, setRepeat] = useState<RepeatDraft>(emptyRepeatDraft);
  const [savedTask, setSavedTask] = useState<Task | null>(null);
  const savedTaskRef = useRef<Task | null>(null);

  const effects: TaskEditorEffects = {
    fillTask: (task: Task) => {
      const drafts = toStepDrafts(task.steps);
      savedTaskRef.current = task;
      setSavedTask(task);
      setTitle(task.title);
      setStatus(task.status);
      setPriority(task.priority);
      setNotes(task.notes);
      setSteps(drafts);
      const dueDraft = toDueDraft(task.due);
      setDue(dueDraft);
      const repeatDraft = toRepeatDraft(task.repeat);
      setRepeat(repeatDraft);
    },
    applyStepDone: (task: Task) => {
      const before = savedTaskRef.current ?? task;
      savedTaskRef.current = task;
      setSavedTask(task);
      setSteps(drafts => applyStepStatuses(drafts, task.steps));
      setStatus(current =>
        task.status === 'done' ? 'done' : keepUnsavedChange(current, before.status, task.status)
      );
      const savedDue = toDueDraft(before.due);
      const movedDue = toDueDraft(task.due);
      setDue(current => keepUnsavedChange(current, savedDue, movedDue));
      const savedRepeat = toRepeatDraft(before.repeat);
      const movedRepeat = toRepeatDraft(task.repeat);
      setRepeat(current => keepUnsavedChange(current, savedRepeat, movedRepeat));
    },
  };

  return {
    draft: { title, status, priority, notes, steps, due, repeat },
    savedTask,
    effects,
    setTitle,
    setStatus,
    setPriority,
    setNotes,
    setSteps,
    setDue,
    setRepeat,
  };
}
