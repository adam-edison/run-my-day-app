import type { Label } from '../label/label.domain';
import type { ListResolvedOperand } from '../list-query/list-query.domain';
import type { NewTaskDraft } from '../task/new-task.domain';
import type {
  TaskViewCondition,
  TaskViewGroup,
  TaskViewValue,
} from '../task-view/task-view.domain';

export type NewTaskValues = Pick<
  NewTaskDraft,
  'status' | 'priority' | 'categoryId' | 'tagIds' | 'due' | 'repeat'
>;

export type NewTaskValueField = 'status' | 'priority' | 'category' | 'tags' | 'due';

export interface NewTaskRepeatInput {
  isRepeated: TaskViewValue;
  due: NewTaskDraft['due'];
  dueConditions: TaskViewCondition[];
  today: string;
}

export interface NewTaskValuesInput {
  filter: TaskViewGroup;
  defaults: NewTaskValues;
  labels: Label[];
  today: string;
}

export interface NewTaskFieldInput {
  conditions: TaskViewCondition[];
  fallback: TaskViewValue;
  options: readonly string[] | null;
  today: string;
}

export interface NewTaskCandidateInput {
  operand: ListResolvedOperand;
  options: readonly string[] | null;
  today: string;
}
