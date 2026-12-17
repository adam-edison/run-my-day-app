import { StyleSheet, View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { ReadOnlyFields } from '../../form/components/ReadOnlyFields.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { TaskEditorFormProps } from '../task.domain';
import { DueFields } from './DueFields.component';
import { DuplicateLink } from './DuplicateLink.component';
import { PriorityMenu } from './PriorityMenu.component';
import { StatusMenu } from './StatusMenu.component';
import { StepList } from './StepList.component';
import { TaskNotes } from './TaskNotes.component';

export function TaskEditorForm({
  title,
  titleError,
  saveStatusText,
  errorMessage,
  canEdit,
  canChangeStatus,
  isReadOnly,
  duplicateOf,
  onChangeTitle,
  status,
  isRepeating,
  onChangeStatus,
  canComplete,
  isSlidingIn,
  onCompleteTask,
  priority,
  onChangePriority,
  notes,
  notesError,
  onChangeNotes,
  due,
  completedDue,
  repeat,
  dueError,
  calendarSettings,
  onChangeDue,
  steps,
  stepsError,
  stepMode,
  canMarkStepDone,
  selectedKeys,
  stepActions,
  undoControls,
  toast,
}: TaskEditorFormProps) {
  return (
    <View style={styles.form}>
      <ThemedText variant="muted" aria-live="polite">
        {saveStatusText}
      </ThemedText>
      <FormErrorMessage message={errorMessage} />
      <ReadOnlyFields isReadOnly={isReadOnly}>
        <FormField
          label="Title"
          value={title}
          errorMessage={titleError}
          onChangeText={onChangeTitle}
          editable={canEdit}
          focusable={canEdit}
        />
      </ReadOnlyFields>
      <StatusMenu
        status={status}
        isRepeating={isRepeating}
        canEdit={canChangeStatus}
        canComplete={canComplete}
        isSlidingIn={isSlidingIn}
        onChangeStatus={onChangeStatus}
        onCompleteTask={onCompleteTask}
      />
      {duplicateOf !== null && <DuplicateLink duplicateOf={duplicateOf} />}
      <ReadOnlyFields isReadOnly={isReadOnly}>
        <PriorityMenu priority={priority} canEdit={canEdit} onChangePriority={onChangePriority} />
        <DueFields
          due={due}
          completedDue={completedDue}
          isSlidingIn={isSlidingIn}
          repeat={repeat}
          dueError={dueError}
          canEdit={canEdit}
          calendarSettings={calendarSettings}
          onChangeDue={onChangeDue}
        />
      </ReadOnlyFields>
      <TaskNotes
        notes={notes}
        notesError={notesError}
        canEdit={canEdit}
        isReadOnly={isReadOnly}
        onChangeNotes={onChangeNotes}
      />
      <ReadOnlyFields isReadOnly={isReadOnly}>
        <StepList
          steps={steps}
          stepsError={stepsError}
          canEdit={canEdit}
          stepMode={stepMode}
          canMarkStepDone={canMarkStepDone}
          selectedKeys={selectedKeys}
          stepActions={stepActions}
          undoControls={undoControls}
          toast={toast}
        />
      </ReadOnlyFields>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
});
