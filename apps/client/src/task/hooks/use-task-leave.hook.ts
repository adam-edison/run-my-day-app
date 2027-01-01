import type { TaskEditorActor } from '@run-my-day/core/task-editor';
import { useEffect } from 'react';

import { useAreaLeave } from '../../navigation/hooks/use-area-leave.hook';
import { useBlockedLeave } from '../../navigation/hooks/use-blocked-leave.hook';
import type { TaskLeaveInput } from '../task.domain';

export function useTaskLeave({
  actor,
  comments,
  isLeaveBlocked,
  hasError,
  isDone,
  onDone,
}: TaskLeaveInput) {
  const { saveStatus, isConfirmingLeave } = comments.state;
  const hasUnsavedComment = saveStatus !== 'saved';
  const hasCommentError = hasUnsavedComment && saveStatus !== 'saving';
  useLeaveAfterComments(comments.actor, actor);
  useAreaLeave(() => actor.send({ type: 'pageLeft' }));

  return useBlockedLeave({
    isLeaveBlocked: isLeaveBlocked || (hasUnsavedComment && !isDone),
    hasError: hasError || (hasCommentError && !isDone),
    isDone,
    onDone,
    send: event => {
      const isForComments = isConfirmingLeave || hasUnsavedComment;
      const target = isForComments ? comments.actor : actor;
      target.send(event);
    },
  });
}

function useLeaveAfterComments(
  commentsActor: TaskLeaveInput['comments']['actor'],
  actor: TaskEditorActor
): void {
  useEffect(() => {
    const subscription = commentsActor.on('readyToLeave', () =>
      actor.send({ type: 'leaveRequested' })
    );
    return () => subscription.unsubscribe();
  }, [actor, commentsActor]);
}
