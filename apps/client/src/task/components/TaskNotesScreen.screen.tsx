import { isLockedStatus } from '@run-my-day/core/task';
import type { TaskEditorState } from '@run-my-day/core/task-editor';
import type { TaskCommentListState } from '@run-my-day/core/task-comment-list';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import { useEffect } from 'react';

import { IconButton } from '../../form/components/IconButton.component';
import { useSaveProblemToast } from '../../layout/hooks/use-save-problem-toast.hook';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { TaskComments } from '../../task-comment/components/TaskComments.component';
import { COMMENT_SAVE_ERRORS } from '../../task-comment/task-comment.messages';
import { useOpenTask } from '../task-editor.context';
import type { TaskNotesScreenProps } from '../task.domain';
import { toTaskSaveProblem } from '../task.messages';
import { TaskLoadMessage } from './TaskLoadMessage.component';
import { TaskNotes } from './TaskNotes.component';

export function TaskNotesScreen({ onBack }: TaskNotesScreenProps) {
  const { editor, comments, headers, notesImage, commentImage } = useOpenTask();
  const { state, dayAndTimeHistory, calendarDate } = editor;
  const { phase } = state;
  const { closeComments } = comments;
  useEffect(() => closeComments, [closeComments]);
  useScreenTitleNote({ text: state.title, place: 'above' });
  useScreenHeaderActions({
    start: <IconButton label="Back to the task" icon={ArrowLeft} isInBar onPress={onBack} />,
    end: null,
  });
  const isSaving = state.saveStatus === 'saving' || comments.state.saveStatus === 'saving';
  const problem = toSaveProblem(state, comments.state);
  useSaveProblemToast(problem, isSaving);

  if (phase === 'loading' || phase === 'loadFailed') {
    return <TaskLoadMessage state={state} onRetry={editor.retryLoad} />;
  }

  const canEdit = phase === 'ready' && !isLockedStatus(state.status);

  return (
    <>
      <TaskNotes
        notes={state.notes}
        notesError={state.notesError}
        canEdit={canEdit}
        headers={headers}
        image={notesImage}
        onChangeNotes={editor.changeNotes}
      />
      <TaskComments
        comments={comments}
        headers={headers}
        image={commentImage}
        dayAndTimeHistory={dayAndTimeHistory}
        today={calendarDate}
        canEdit={canEdit}
      />
    </>
  );
}

function toSaveProblem(task: TaskEditorState, comments: TaskCommentListState): string | null {
  const taskProblem = toTaskSaveProblem(task, task.notesError !== null);

  if (taskProblem !== null) {
    return taskProblem;
  }

  if (comments.saveStatus === 'retrying') {
    return COMMENT_SAVE_ERRORS.retrying;
  }

  return comments.saveStatus === 'refused' && comments.rejection !== null
    ? COMMENT_SAVE_ERRORS[comments.rejection]
    : null;
}
