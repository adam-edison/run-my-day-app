import { noFieldErrors, type TaskEditorContext, type TaskEditorInput } from './task-editor.domain';

export function createTaskEditorContext({ id, editEventId }: TaskEditorInput): TaskEditorContext {
  return {
    ...noFieldErrors,
    taskId: id,
    draft: {
      title: '',
      status: 'ready',
      priority: 'none',
      notes: '',
      groups: [],
      steps: [],
      due: { date: '', time: '', isOptional: false },
      repeat: null,
    },
    savedStatus: 'ready',
    editEventId,
    hasPendingChange: false,
    undoRepeatRemoval: false,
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
    isReplaying: false,
    undoEntries: [],
    redoEntries: [],
    typingField: null,
    dayAndTimeHistory: [],
  };
}
