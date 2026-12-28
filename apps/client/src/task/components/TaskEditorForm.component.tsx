import { useId } from 'react';
import { View } from 'react-native';

import { EditorTitleField } from '../../form/components/EditorTitleField.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { TaskLabelRows } from '../../label/components/TaskLabelRows.component';
import { cardPadding } from '../../layout/layout.domain';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { TaskEditorFormProps } from '../task.domain';
import { DueFields } from './DueFields.component';
import { NotesRow } from './NotesRow.component';
import { PriorityMenu } from './PriorityMenu.component';
import { StatusMenu } from './StatusMenu.component';
import { StepList } from './StepList.component';

export function TaskEditorForm({
  title,
  titleError,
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
  categoryId,
  tagIds,
  onChangeLabels,
  notes,
  commentCount,
  onOpenNotes,
  due,
  details,
  isCompleted,
  repeat,
  dueError,
  calendarSettings,
  onChangeDue,
  ...stepListProps
}: TaskEditorFormProps) {
  const styles = useStyles();
  const titleErrorId = useId();
  const hasError = titleError !== null || errorMessage !== null;

  return (
    <View>
      <View style={styles.heading}>
        <EditorTitleField
          label="Title"
          title={title}
          errorId={titleError === null ? null : titleErrorId}
          canEdit={canEdit}
          onChangeTitle={onChangeTitle}
        />
        {hasError && (
          <View style={styles.errors}>
            <FormErrorMessage message={titleError} nativeID={titleErrorId} />
            <FormErrorMessage message={errorMessage} />
          </View>
        )}
      </View>
      <StatusMenu
        status={status}
        isRepeating={repeat !== null}
        canEdit={canChangeStatus}
        canComplete={canComplete}
        isSlidingIn={isSlidingIn}
        onChangeStatus={onChangeStatus}
        onCompleteTask={onCompleteTask}
      />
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
      <TaskLabelRows
        categoryId={categoryId}
        tagIds={tagIds}
        canEdit={canEdit}
        onChange={onChangeLabels}
      />
      <NotesRow notes={notes} commentCount={commentCount} onPress={onOpenNotes} />
      <StepList {...stepListProps} canEdit={canEdit} isReadOnly={isReadOnly} />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  heading: { borderBottomWidth: 1, borderColor: colors.border },
  errors: { gap: 5, paddingHorizontal: cardPadding, paddingBottom: 9 },
}));
