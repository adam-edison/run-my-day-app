import { noFieldErrors, type TaskEditorContext, type TaskEditorInput } from './task-editor.domain';

export function createTaskEditorContext({ id, editEventId }: TaskEditorInput): TaskEditorContext {
  return {
    ...noFieldErrors,
    taskId: id,
    draft: { title: '', steps: [], due: { date: '', time: '' } },
    editEventId,
    hasPendingChange: false,
    isLeaving: false,
    retryCount: 0,
    rejection: null,
    unconfirmedChange: null,
    selectedKeys: [],
    undoDrafts: [],
    redoDrafts: [],
    typingField: null,
  };
}
