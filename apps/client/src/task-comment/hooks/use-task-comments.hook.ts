import {
  type CommentDraft,
  createTaskCommentListMachine,
  toTaskCommentListState,
} from '@run-my-day/core/task-comment-list';
import type { SaveTiming } from '@run-my-day/core/task-editor';
import { useMachine } from '@xstate/react';
import { useCallback, useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import {
  useKeepOnExpiry,
  useRestoreKeptInput,
} from '../../authentication/hooks/use-kept-input.hook';

export function useTaskComments(taskId: string) {
  const { taskCommentApi, ids, deviceData } = useAppClients();
  const [machine] = useState(() =>
    createTaskCommentListMachine(taskCommentApi, { taskId, editEventId: ids.createId() })
  );
  const [snapshot, send, actor] = useMachine(machine);
  const state = toTaskCommentListState(snapshot);
  const { unsavedDrafts } = state;
  const keptKey = `comments-${taskId}`;
  useKeepOnExpiry(keptKey, unsavedDrafts.length === 0 ? null : unsavedDrafts);
  useRestoreKeptInput<CommentDraft[]>(keptKey, state.phase === 'open', drafts =>
    send({ type: 'draftsRestored', drafts })
  );
  useEffect(
    () =>
      deviceData.subscribe(event => {
        if (event === 'commentsChanged') {
          send({ type: 'changeNoticed' });
        }

        if (event === 'copyReplaced') {
          send({ type: 'refreshed' });
        }
      }),
    [deviceData, send]
  );
  const closeComments = useCallback(() => send({ type: 'commentsClosed' }), [send]);

  return {
    actor,
    state,
    closeComments,
    retryLoad(): void {
      send({ type: 'retried' });
    },
    startComment(text: string): void {
      send({ type: 'commentStarted', key: ids.createId(), text });
    },
    changeText(key: string, text: string, timing: SaveTiming): void {
      send({ type: 'textChanged', key, text, timing });
    },
    leaveComment(key: string): void {
      send({ type: 'commentLeft', key });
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
