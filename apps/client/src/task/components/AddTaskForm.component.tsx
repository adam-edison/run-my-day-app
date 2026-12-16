import { AddForm } from '../../form/components/AddForm.component';
import type { AddTaskFormProps } from '../task.domain';
import { ADD_TASK_TEXTS } from '../task.messages';

export function AddTaskForm({
  title,
  titleError,
  canAddTask,
  onChangeTitle,
  onSubmitTask,
  ...formProps
}: AddTaskFormProps) {
  return (
    <AddForm
      {...formProps}
      texts={ADD_TASK_TEXTS}
      value={title}
      fieldError={titleError}
      canAdd={canAddTask}
      onChangeValue={onChangeTitle}
      onSubmit={onSubmitTask}
    />
  );
}
