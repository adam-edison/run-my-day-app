import { BarUndoRedo } from '../../form/components/BarUndoRedo.component';
import { PageSearchLine } from '../../layout/components/PageSearchLine.component';
import type { TaskViewLineProps } from '../task-view.domain';
import { TaskListMenu } from './TaskListMenu.component';
import { TaskViewTitle } from './TaskViewTitle.component';

export function TaskViewLine({
  chosenName,
  count,
  viewListProps,
  search,
  undoControls,
  onSearch,
  ...menuProps
}: TaskViewLineProps) {
  return (
    <PageSearchLine
      label="Search tasks"
      search={search}
      tools={<BarUndoRedo {...undoControls} />}
      trailing={<TaskListMenu {...menuProps} />}
      onSearch={onSearch}
    >
      <TaskViewTitle {...viewListProps} chosenName={chosenName} count={count} />
    </PageSearchLine>
  );
}
