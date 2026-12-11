import {
  createTaskCommentListMachine,
  hasCommentDraft,
  type TaskCommentListState,
} from '@run-my-day/core/task-comment-list';
import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';

export function useTaskComments(taskId: string) {
  const [newText, setNewText] = useState('');
  const [editText, setEditText] = useState('');

  const { taskCommentApi } = useAppClients();
  const [machine] = useState(() =>
    createTaskCommentListMachine(taskCommentApi, { clearNewText: () => setNewText('') }, { taskId })
  );
  const [snapshot, send, actor] = useMachine(machine);
  const state: TaskCommentListState = {
    ...snapshot.context,
    phase: snapshot.value,
    newText,
    editText,
  };

  return {
    state,
    hasDraft: hasCommentDraft(state),
    retryLoad(): void {
      send({ type: 'retried' });
    },
    changeNewText(value: string): void {
      if (actor.getSnapshot().value === 'ready') {
        setNewText(value);
        send({ type: 'newTextChanged' });
      }
    },
    addComment(): void {
      send({ type: 'submitted', text: newText });
    },
    startEdit(commentId: string): void {
      const comment = snapshot.context.comments.find(saved => saved.id === commentId);

      if (actor.getSnapshot().value === 'ready' && comment !== undefined) {
        setEditText(comment.text);
        send({ type: 'editRequested', commentId });
      }
    },
    changeEditText(value: string): void {
      if (actor.getSnapshot().value === 'editing') {
        setEditText(value);
        send({ type: 'editTextChanged' });
      }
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
