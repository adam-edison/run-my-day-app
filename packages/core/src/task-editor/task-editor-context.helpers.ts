import {
  noFieldErrors,
  type TaskDraft,
  type TaskEditorContext,
  type TaskEditorInput,
} from './task-editor.domain';

const emptyDraft: TaskDraft = {
  title: '',
  status: 'ready',
  priority: 'none',
  categoryId: null,
  tagIds: [],
  notes: '',
  groups: [],
  steps: [],
  due: { date: '', time: '', isOptional: false },
  repeat: null,
};

export function createTaskEditorContext({ id, editEventId }: TaskEditorInput): TaskEditorContext {
  return {
    ...noFieldErrors,
    taskId: id,
    draft: emptyDraft,
    savedDraft: emptyDraft,
    sentDraft: null,
    heldTask: null,
    editEventId,
    undoRepeatRemoval: false,
    isDueUndone: false,
    postponements: [],
    isLeaving: false,
    retryCount: 0,
    rejection: null,
    tooLongRoutineNames: [],
    unconfirmedChange: null,
    completedDue: null,
    selectedKeys: [],
    savedProgress: {
      status: 'ready',
      steps: [],
      due: null,
      repeat: null,
      lastCompletedAt: null,
      completionCount: 0,
    },
    pendingAction: { type: 'completeTask' },
    pendingCompletionId: '',
    isReplaying: false,
    undoEntries: [],
    redoEntries: [],
    typingField: null,
    dayAndTimeHistory: [],
  };
}
