import { isLockedStatus, taskStatusLabels } from '@run-my-day/core/task';
import type { TaskEditorState } from '@run-my-day/core/task-editor';
import Archive from 'lucide-react-native/icons/archive';
import CheckCheck from 'lucide-react-native/icons/check-check';
import ListPlus from 'lucide-react-native/icons/list-plus';
import { View } from 'react-native';

import { EditorHeaderActions } from '../../form/components/EditorHeaderActions.component';
import { PageMessage } from '../../layout/components/PageMessage.component';
import { useScreenSaveStatus } from '../../layout/hooks/use-screen-save-status.hook';
import { useScreenTitle } from '../../layout/hooks/use-screen-title.hook';
import { useScreenToast } from '../../layout/hooks/use-screen-toast.hook';
import { useBackLabel } from '../../navigation/hooks/use-back-label.hook';
import { EditorOutline } from '../../outline/components/EditorOutline.component';
import { useOutlineMenu } from '../../outline/hooks/use-outline-menu.hook';
import type { OpenTask } from '../open-task.domain';
import { useOpenTask } from '../task-editor.context';
import type { TaskEditorScreenProps } from '../task.domain';
import { toTaskErrorMessage, toTaskLoadErrorMessage } from '../task.messages';
import { CompletionToast } from './CompletionToast.component';
import { TaskEditorForm } from './TaskEditorForm.component';

export function TaskEditorScreen({ onDone, onOpenNotes }: TaskEditorScreenProps) {
  const { editor, comments } = useOpenTask();
  const { state, completion, stepActions } = editor;
  const { phase, saveStatus, rejection } = state;
  const access = toEditAccess(state);
  const outline = useOutlineMenu();
  const backLabel = useBackLabel('tasks');
  useScreenTitle(state.title);
  useScreenSaveStatus(
    saveStatus,
    access.isReadOnly ? `${taskStatusLabels[state.status]}, read-only` : null
  );
  useScreenToast({
    edge: 'bottom',
    contents: (
      <CompletionToast
        nextDueText={completion.nextDueText}
        canUndo={state.canUndo}
        onUndo={editor.undo}
        onClose={editor.closeCompletion}
      />
    ),
  });
  const undoControls = {
    canUndo: state.canUndo,
    canRedo: state.canRedo,
    onUndo: editor.undo,
    onRedo: editor.redo,
  };
  const header = (
    <EditorHeaderActions
      phase={phase}
      backLabel={backLabel}
      undoControls={undoControls}
      menuItems={[
        ...toStepMenuItems(editor, access),
        outline.menuItem,
        ...toArchiveMenuItems(editor),
      ]}
      onLeave={editor.requestLeave}
      onClose={onDone}
    />
  );

  if (phase === 'loading') {
    return (
      <>
        {header}
        <PageMessage kind="loading" message="Loading your task…" />
      </>
    );
  }

  if (phase === 'loadFailed') {
    return (
      <>
        {header}
        <PageMessage
          kind="failed"
          message={toTaskLoadErrorMessage(state)}
          onRetry={rejection === null ? editor.retryLoad : undefined}
        />
      </>
    );
  }

  if (phase === 'done') {
    return null;
  }

  return (
    <View role="form" aria-label="Edit task">
      {header}
      <TaskEditorForm
        title={state.title}
        titleError={state.titleError}
        errorMessage={toTaskErrorMessage(state)}
        canEdit={access.canEdit}
        canChangeStatus={access.canChangeStatus}
        isReadOnly={access.isReadOnly}
        onChangeTitle={editor.changeTitle}
        status={completion.status}
        onChangeStatus={editor.changeStatus}
        canComplete={access.canComplete}
        isSlidingIn={completion.isSlidingIn}
        onCompleteTask={editor.completeTask}
        priority={state.priority}
        onChangePriority={editor.changePriority}
        notes={state.notes}
        commentCount={comments.state.phase === 'open' ? comments.state.rows.length : null}
        onOpenNotes={() => {
          stepActions.stopSelecting();
          stepActions.stopInserting();
          onOpenNotes();
        }}
        due={state.due}
        details={editor.details}
        isCompleted={completion.completedDue !== null}
        repeat={state.repeat}
        dueError={state.dueDateError ?? state.dueTimeError}
        calendarSettings={editor.calendarSettings}
        onChangeDue={editor.changeDue}
        steps={state.steps}
        groups={state.groups}
        stepsError={state.stepsError}
        stepMode={state.stepMode}
        canMarkStepDone={access.canMarkStepDone}
        selectedKeys={state.selectedKeys}
        stepActions={stepActions}
        undoControls={undoControls}
      />
      <EditorOutline
        isOpen={outline.isOpen}
        isSaving={saveStatus === 'saving'}
        onClose={outline.close}
      />
    </View>
  );
}

function toStepMenuItems(
  { state, stepActions }: OpenTask['editor'],
  { canEdit, isReadOnly }: ReturnType<typeof toEditAccess>
) {
  if (isReadOnly) {
    return [];
  }

  const isDisabled = !canEdit || state.stepMode !== 'editing';
  return [
    {
      label: 'Select steps',
      icon: CheckCheck,
      isDisabled,
      onPress: stepActions.startSelecting,
    },
    {
      label: 'Insert between steps',
      icon: ListPlus,
      isDisabled,
      onPress: stepActions.startInserting,
    },
  ];
}

function toArchiveMenuItems({ state, requestArchive }: OpenTask['editor']) {
  if (state.status === 'archived') {
    return [];
  }

  const isDisabled = state.phase !== 'ready';
  return [{ label: 'Archive task', icon: Archive, isDisabled, onPress: requestArchive }];
}

function toEditAccess({ phase, saveStatus, status, isSavingProgress }: TaskEditorState) {
  const canChangeStatus = phase === 'ready';
  const isReadOnly = isLockedStatus(status);
  const canEdit = canChangeStatus && !isReadOnly;
  const isSettled = saveStatus === 'saved' && !isSavingProgress;
  const canComplete = canChangeStatus && isSettled;
  const canMarkStepDone = canEdit && isSettled;
  return {
    canChangeStatus,
    isReadOnly,
    canEdit,
    canComplete,
    canMarkStepDone,
  };
}
