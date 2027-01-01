import type { RoutineEditorState } from '@run-my-day/core/routine-editor';
import { View } from 'react-native';

import { EditorHeaderActions } from '../../form/components/EditorHeaderActions.component';
import { EditorHeading } from '../../form/components/EditorHeading.component';
import { useScreenSaveStatus } from '../../layout/hooks/use-screen-save-status.hook';
import { useScreenTitle } from '../../layout/hooks/use-screen-title.hook';
import { useScrollToTop } from '../../layout/hooks/use-scroll-to-top.hook';
import { useBackLabel } from '../../navigation/hooks/use-back-label.hook';
import { EditorOutline } from '../../outline/components/EditorOutline.component';
import { useOutlineMenu } from '../../outline/hooks/use-outline-menu.hook';
import { useOpenRoutine } from '../routine-editor.context';
import type { RoutineEditorScreenProps } from '../routine.domain';
import { toRoutineMenuItems } from '../routine-menu.helpers';
import { toTaskAddError } from '../routine-add.messages';
import { toCreatedTaskError, toRoutineEditorError } from '../routine.messages';
import { AddEntryForm } from './AddEntryForm.component';
import { EntryList } from './EntryList.component';
import { RoutineLastRun } from './RoutineLastRun.component';
import { RoutineLoadMessage } from './RoutineLoadMessage.component';
import { RoutineMusicRow } from './RoutineMusicRow.component';
import { RoutineTitleAction } from './RoutineTitleAction.component';

export function RoutineEditorScreen({
  id,
  onDone,
  onOpenSettings,
  onOpenMusic,
}: RoutineEditorScreenProps) {
  const editor = useOpenRoutine();
  const { state } = editor;
  const { phase, saveStatus } = state;
  useScreenTitle(state.name);
  const showReason = useScrollToTop();
  useScreenSaveStatus(saveStatus, state.isArchived ? 'Archived, read-only' : null, showReason);
  const canEdit = phase === 'ready' && !state.isArchived;
  const outline = useOutlineMenu();
  const backLabel = useBackLabel('routines');
  const header = (
    <EditorHeaderActions
      phase={phase}
      backLabel={backLabel}
      undoControls={editor.undoControls}
      menuItems={toRoutineMenuItems(editor, outline.menuItem, onOpenSettings)}
      onLeave={editor.requestLeave}
      onClose={onDone}
    />
  );

  if (phase === 'loading' || phase === 'loadFailed') {
    return (
      <>
        {header}
        <RoutineLoadMessage />
      </>
    );
  }

  if (phase === 'done') {
    return null;
  }

  const reasons = toShownReasons(state, editor.isPickerOpen);

  return (
    <View role="form" aria-label="Edit routine">
      {header}
      <EditorHeading
        name={state.name}
        nameError={state.nameError}
        reasons={reasons.page}
        canEdit={canEdit}
        onChangeName={editor.changeName}
      >
        <RoutineTitleAction
          id={id}
          isArchived={state.isArchived}
          canEdit={canEdit}
          saveStatus={saveStatus}
          isSettled={!state.isLeaveBlocked}
          onRestore={editor.restore}
        />
      </EditorHeading>
      <RoutineMusicRow music={state.music} canEdit={canEdit} onPress={onOpenMusic} />
      <RoutineLastRun text={editor.lastRunText} />
      <EntryList
        undoControls={editor.undoControls}
        entries={state.entries}
        canEdit={canEdit}
        entryMode={state.entryMode}
        selectedKeys={state.selectedKeys}
        entryActions={editor.entryActions}
      />
      {!state.isArchived && state.entryMode === 'editing' && (
        <AddEntryForm
          routineName={state.name}
          title={editor.taskTitle}
          titleError={state.taskTitleError}
          saveError={toTaskAddError(state.taskAddProblem, editor.isPickerOpen)}
          editorError={reasons.picker}
          matches={editor.matches}
          canAdd={canEdit}
          isAdding={state.isAddingTask}
          addedName={editor.addedName}
          onChangeTitle={editor.changeTaskTitle}
          onChooseEntry={editor.chooseEntry}
          onSubmitTitle={editor.submitTaskTitle}
          isPickerOpen={editor.isPickerOpen}
          onOpenPicker={editor.openPicker}
          onClosePicker={editor.closePicker}
        />
      )}
      <EditorOutline
        isOpen={outline.isOpen}
        isSaving={saveStatus === 'saving'}
        onClose={outline.close}
      />
    </View>
  );
}

function toShownReasons(state: RoutineEditorState, isPickerOpen: boolean) {
  const screenError = toRoutineEditorError(state.rejection, state.unconfirmedChange);

  if (isPickerOpen) {
    return { page: [], picker: state.entriesError ?? screenError };
  }

  const createdTaskError = toCreatedTaskError(state.createdTaskProblem);
  return { page: [state.entriesError, screenError, createdTaskError], picker: null };
}
