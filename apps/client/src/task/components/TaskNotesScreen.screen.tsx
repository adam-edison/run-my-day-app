import { isLockedStatus } from '@run-my-day/core/task';
import type { TaskEditorState } from '@run-my-day/core/task-editor';
import type { TaskCommentListState } from '@run-my-day/core/task-comment-list';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import { useEffect, useState } from 'react';

import { SAVE_STATUS_TEXTS } from '../../form/autosave.messages';
import { IconButton } from '../../form/components/IconButton.component';
import { PageMessage } from '../../layout/components/PageMessage.component';
import { Toast } from '../../layout/components/Toast.component';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { useScreenToast } from '../../layout/hooks/use-screen-toast.hook';
import { TaskComments } from '../../task-comment/components/TaskComments.component';
import { COMMENT_SAVE_ERRORS } from '../../task-comment/task-comment.messages';
import { useOpenTask } from '../task-editor.context';
import type { TaskNotesScreenProps } from '../task.domain';
import { toTaskErrorMessage, toTaskLoadErrorMessage } from '../task.messages';
import { TaskNotes } from './TaskNotes.component';

export function TaskNotesScreen({ onBack }: TaskNotesScreenProps) {
  const { editor, comments, notesImage, commentImage } = useOpenTask();
  const { state, dayAndTimeHistory, calendarSettings } = editor;
  const { phase, rejection } = state;
  const { closeComments } = comments;
  useEffect(() => closeComments, [closeComments]);
  useScreenTitleNote({ text: state.title, place: 'above' });
  useScreenHeaderActions({
    start: <IconButton label="Back to the task" icon={ArrowLeft} isInBar onPress={onBack} />,
    end: null,
  });
  const [lastProblem, setLastProblem] = useState<string | null>(null);
  const isSaving = state.saveStatus === 'saving' || comments.state.saveStatus === 'saving';
  const problem = toSaveProblem(state, comments.state) ?? (isSaving ? lastProblem : null);

  if (problem !== lastProblem) {
    setLastProblem(problem);
  }

  useScreenToast({ edge: 'top', contents: <Toast message={problem} /> });

  if (phase === 'loading') {
    return <PageMessage kind="loading" message="Loading your task…" />;
  }

  if (phase === 'loadFailed') {
    return (
      <PageMessage
        kind="failed"
        message={toTaskLoadErrorMessage(state)}
        onRetry={rejection === null ? editor.retryLoad : undefined}
      />
    );
  }

  const canEdit = phase === 'ready' && !isLockedStatus(state.status);

  return (
    <>
      <TaskNotes
        notes={state.notes}
        notesError={state.notesError}
        canEdit={canEdit}
        image={notesImage}
        onChangeNotes={editor.changeNotes}
      />
      <TaskComments
        comments={comments}
        image={commentImage}
        dayAndTimeHistory={dayAndTimeHistory}
        today={calendarSettings.today}
        canEdit={canEdit}
      />
    </>
  );
}

function toSaveProblem(task: TaskEditorState, comments: TaskCommentListState): string | null {
  if (task.saveStatus === 'refused') {
    return toTaskErrorMessage(task) ?? SAVE_STATUS_TEXTS.refused;
  }

  if (task.saveStatus === 'retrying') {
    return SAVE_STATUS_TEXTS.retrying;
  }

  if (task.saveStatus === 'invalid') {
    return task.notesError === null
      ? 'Not saved. Fix the errors on the task page to save.'
      : SAVE_STATUS_TEXTS.invalid;
  }

  if (comments.saveStatus === 'retrying') {
    return COMMENT_SAVE_ERRORS.retrying;
  }

  return comments.saveStatus === 'refused' && comments.rejection !== null
    ? COMMENT_SAVE_ERRORS[comments.rejection]
    : null;
}
