import { useId } from 'react';
import { StyleSheet, View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { ReadOnlyFields } from '../../form/components/ReadOnlyFields.component';
import { Card } from '../../layout/components/Card.component';
import { EditorSection } from '../../layout/components/EditorSection.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { radius, spacing } from '../../theme/theme.domain';
import type { TaskEditorFormProps } from '../task.domain';
import { DueFields } from './DueFields.component';
import { PriorityMenu } from './PriorityMenu.component';
import { StatusMenu } from './StatusMenu.component';
import { StepList } from './StepList.component';
import { TaskNotes } from './TaskNotes.component';
import { TaskTitleField } from './TaskTitleField.component';

export function TaskEditorForm({
  taskId,
  title,
  titleError,
  saveStatusText,
  errorMessage,
  canEdit,
  canChangeStatus,
  isReadOnly,
  onChangeTitle,
  status,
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
  details,
  isCompleted,
  repeat,
  dueError,
  calendarSettings,
  onChangeDue,
  steps,
  groups,
  stepsError,
  stepMode,
  canMarkStepDone,
  selectedKeys,
  stepActions,
  undoControls,
  toast,
}: TaskEditorFormProps) {
  const titleErrorId = useId();

  return (
    <View style={styles.form}>
      <View style={styles.heading}>
        <ReadOnlyFields isReadOnly={isReadOnly}>
          <TaskTitleField
            title={title}
            errorId={titleError === null ? null : titleErrorId}
            canEdit={canEdit}
            onChangeTitle={onChangeTitle}
          />
        </ReadOnlyFields>
        <ThemedText variant="muted" aria-live="polite">
          {saveStatusText}
        </ThemedText>
        <FormErrorMessage message={titleError} nativeID={titleErrorId} />
        <FormErrorMessage message={errorMessage} />
      </View>
      <Card style={styles.details}>
        <StatusMenu
          status={status}
          isRepeating={repeat !== null}
          canEdit={canChangeStatus}
          canComplete={canComplete}
          isSlidingIn={isSlidingIn}
          onChangeStatus={onChangeStatus}
          onCompleteTask={onCompleteTask}
        />
        <ReadOnlyFields isReadOnly={isReadOnly} hasGap={false}>
          <PriorityMenu priority={priority} canEdit={canEdit} onChangePriority={onChangePriority} />
          <DueFields
            due={due}
            details={details}
            isCompleted={isCompleted}
            isSlidingIn={isSlidingIn}
            repeat={repeat}
            dueError={dueError}
            canEdit={canEdit}
            calendarSettings={calendarSettings}
            onChangeDue={onChangeDue}
          />
        </ReadOnlyFields>
      </Card>
      <EditorSection>
        <TaskNotes
          taskId={taskId}
          notes={notes}
          notesError={notesError}
          canEdit={canEdit}
          isReadOnly={isReadOnly}
          onChangeNotes={onChangeNotes}
        />
      </EditorSection>
      <EditorSection>
        <ReadOnlyFields isReadOnly={isReadOnly}>
          <StepList
            steps={steps}
            groups={groups}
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
      </EditorSection>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
  heading: { gap: spacing.xs },
  details: {
    gap: 0,
    padding: 0,
    borderRadius: radius.base,
    boxShadow: 'none',
    overflow: 'hidden',
  },
});
