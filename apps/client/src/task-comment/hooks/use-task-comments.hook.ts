import {
  createTaskCommentListMachine,
  type TaskCommentListState,
} from '@run-my-day/core/task-comment-list';
import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import {
  useKeepOnExpiry,
  useKeptInput,
  useRestoreKeptInput,
} from '../../authentication/hooks/use-kept-input.hook';
import type { KeptCommentEdit } from '../task-comment.domain';

export function useTaskComments(taskId: string) {
  const newTextKey = `comment-${taskId}`;
  const [newText, setNewText] = useState(useKeptInput<string>(newTextKey) ?? '');
  const [editText, setEditText] = useState('');
  useKeepOnExpiry(newTextKey, newText || null);

  const { taskCommentApi, ids } = useAppClients();
  const [machine] = useState(() =>
    createTaskCommentListMachine(
      taskCommentApi,
      { clearNewText: () => setNewText(''), setEditText },
      { taskId, editEventId: ids.createId() }
    )
  );
  const [snapshot, send] = useMachine(machine);
  const editKey = `comment-edit-${taskId}`;
  const { editingCommentId } = snapshot.context;
  const keptEdit =
    editingCommentId === null ? null : { commentId: editingCommentId, text: editText };
  useKeepOnExpiry(editKey, keptEdit);
  useRestoreKeptInput<KeptCommentEdit>(editKey, snapshot.value === 'ready', kept => {
    send({ type: 'editRequested', commentId: kept.commentId });
    setEditText(kept.text);
  });
  const state: TaskCommentListState = {
    ...snapshot.context,
    phase: snapshot.value,
    newText,
    editText,
  };

  return {
    state,
    retryLoad(): void {
      send({ type: 'retried' });
    },
    changeNewText(value: string): void {
      setNewText(value);
      send({ type: 'newTextChanged' });
    },
    addComment(): void {
      send({ type: 'submitted', text: newText, operationId: ids.createId() });
    },
    startEdit(commentId: string): void {
      send({ type: 'editRequested', commentId });
    },
    changeEditText(value: string): void {
      setEditText(value);
      send({ type: 'editTextChanged' });
    },
    saveEdit(): void {
      send({ type: 'editSubmitted', text: editText });
    },
    cancelEdit(): void {
      send({ type: 'editCanceled' });
    },
    requestDelete(commentId: string): void {
      send({ type: 'deleteRequested', commentId });
    },
    cancelDelete(): void {
      send({ type: 'deleteCanceled' });
    },
    confirmDelete(): void {
      send({ type: 'deleteConfirmed' });
    },
  };
}
