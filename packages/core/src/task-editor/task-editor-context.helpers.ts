import { noFieldErrors, type TaskEditorContext, type TaskEditorInput } from './task-editor.domain';

export function createTaskEditorContext({ id, editEventId }: TaskEditorInput): TaskEditorContext {
  return {
    ...noFieldErrors,
    taskId: id,
    draft: { title: '', status: 'ready', steps: [], due: { date: '', time: '' } },
    savedStatus: 'ready',
    editEventId,
    hasPendingChange: false,
    isLeaving: false,
    retryCount: 0,
    rejection: null,
    unconfirmedChange: null,
    selectedKeys: [],
    savedProgress: { status: 'ready', steps: [] },
    undoEntries: [],
    redoEntries: [],
    typingField: null,
    dayAndTimeHistory: [],
  };
}
