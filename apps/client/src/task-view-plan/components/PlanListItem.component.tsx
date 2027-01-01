import { PageListHeader } from '../../navigation/components/PageListHeader.component';
import type { PlanItem } from '../task-view-plan.domain';
import { NO_TASKS_TEXT } from '../task-view-plan.messages';
import { NoPlanTasks } from './NoPlanTasks.component';
import { PlanDayItem } from './PlanDayItem.component';
import { PlanTaskItem } from './PlanTaskItem.component';

export function PlanListItem({ item }: { item: PlanItem }) {
  if (item.type === 'day') {
    return <PlanDayItem day={item.day} />;
  }

  if (item.type === 'heading') {
    return <PageListHeader label={item.label} />;
  }

  return item.type === 'task' ? (
    <PlanTaskItem row={item.row} index={item.index} />
  ) : (
    <NoPlanTasks text={NO_TASKS_TEXT} />
  );
}
