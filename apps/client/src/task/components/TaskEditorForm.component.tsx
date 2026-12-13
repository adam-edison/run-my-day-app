import { StyleSheet, View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { TaskEditorFormProps } from '../task.domain';
import { DueFields } from './DueFields.component';
import { RepeatFields } from './RepeatFields.component';
import { StatusMenu } from './StatusMenu.component';
import { StepList } from './StepList.component';

export function TaskEditorForm({
  title,
  titleError,
  saveStatusText,
  errorMessage,
  canEdit,
  onChangeTitle,
  status,
  onChangeStatus,
  canComplete,
  onCompleteTask,
  due,
  dueDateError,
  dueTimeError,
  onChangeDue,
  repeat,
  repeatError,
  onChangeRepeat,
  steps,
  stepsError,
  stepMode,
  canMarkStepDone,
  selectedKeys,
  stepActions,
  undoControls,
}: TaskEditorFormProps) {
  return (
    <View style={styles.form}>
      <ThemedText variant="muted" aria-live="polite">
        {saveStatusText}
      </ThemedText>
      <FormField
        label="Title"
        value={title}
        errorMessage={titleError}
        onChangeText={onChangeTitle}
        editable={canEdit}
      />
      <StatusMenu
        status={status}
        canEdit={canEdit}
        canComplete={canComplete}
        onChangeStatus={onChangeStatus}
        onCompleteTask={onCompleteTask}
      />
      <DueFields
        due={due}
        dueDateError={dueDateError}
        dueTimeError={dueTimeError}
        canEdit={canEdit}
        onChangeDue={onChangeDue}
      />
      <RepeatFields
        repeat={repeat}
        dueDate={due.date}
        repeatError={repeatError}
        canEdit={canEdit}
        onChangeRepeat={onChangeRepeat}
      />
      <StepList
        steps={steps}
        stepsError={stepsError}
        canEdit={canEdit}
        stepMode={stepMode}
        canMarkStepDone={canMarkStepDone}
        selectedKeys={selectedKeys}
        stepActions={stepActions}
        undoControls={undoControls}
      />
      <FormErrorMessage message={errorMessage} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
});
