import { AddForm } from '../../form/components/AddForm.component';
import type { AddTaskFormProps } from '../task.domain';

const ADD_TASK_TEXTS = {
  formLabel: 'Add a task',
  fieldLabel: 'Task title',
  placeholder: 'Add a task, press Enter',
  savingMessage: 'Adding task…',
};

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
