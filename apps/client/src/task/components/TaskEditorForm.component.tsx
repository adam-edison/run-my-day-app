import { StyleSheet, View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { TaskEditorFormProps } from '../task.domain';
import { DueFields } from './DueFields.component';
import { PriorityMenu } from './PriorityMenu.component';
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
  isRepeating,
  onChangeStatus,
  canComplete,
  isSlidingIn,
  onCompleteTask,
  priority,
  onChangePriority,
  due,
  completedDue,
  isOverdue,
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
      <FormField
        label="Title"
        value={title}
        errorMessage={titleError}
        onChangeText={onChangeTitle}
        editable={canEdit}
      />
      <StatusMenu
        status={status}
        isRepeating={isRepeating}
        canEdit={canEdit}
        canComplete={canComplete}
        isSlidingIn={isSlidingIn}
        onChangeStatus={onChangeStatus}
        onCompleteTask={onCompleteTask}
      />
      <PriorityMenu priority={priority} canEdit={canEdit} onChangePriority={onChangePriority} />
      <DueFields
        due={due}
        completedDue={completedDue}
        isOverdue={isOverdue}
        isSlidingIn={isSlidingIn}
        repeat={repeat}
        dueError={dueError}
        canEdit={canEdit}
        calendarSettings={calendarSettings}
        onChangeDue={onChangeDue}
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
        toast={toast}
      />
      <FormErrorMessage message={errorMessage} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
});
