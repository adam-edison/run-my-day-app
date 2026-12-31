import { View } from 'react-native';

import { EditorHeading } from '../../form/components/EditorHeading.component';
import { TaskLabelRows } from '../../label/components/TaskLabelRows.component';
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
  startAction,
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
  hasExtraCompletions,
  calendarSettings,
  onChangeDue,
  onOpenSettings,
  ...stepListProps
}: TaskEditorFormProps) {
  return (
    <View>
      <EditorHeading
        label="Title"
        name={title}
        nameError={titleError}
        reasons={[errorMessage]}
        canEdit={canEdit}
        onChangeName={onChangeTitle}
      >
        {startAction}
      </EditorHeading>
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
        hasExtraCompletions={hasExtraCompletions}
        canEdit={canEdit}
        calendarSettings={calendarSettings}
        onChangeDue={onChangeDue}
        onOpenSettings={onOpenSettings}
      />
      <TaskLabelRows
        categoryId={categoryId}
        tagIds={tagIds}
        canEdit={canEdit}
        onChange={onChangeLabels}
      />
      <NotesRow notes={notes} commentCount={commentCount} onPress={onOpenNotes} />
      <StepList
        {...stepListProps}
        saveError={errorMessage}
        canEdit={canEdit}
        isReadOnly={isReadOnly}
      />
    </View>
  );
}
