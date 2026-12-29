import { BackButton } from '../../navigation/components/BackButton.component';
import { useTaskViewPlan } from '../hooks/use-task-view-plan.hook';
import type { TaskViewPlanScreenProps } from '../task-view-plan.domain';
import { TaskViewPlan } from './TaskViewPlan.component';
import { TaskViewPlanMessage } from './TaskViewPlanMessage.component';

export function TaskViewPlanScreen({ viewId }: TaskViewPlanScreenProps) {
  const plan = useTaskViewPlan(viewId);

  if (plan.phase !== 'ready') {
    return (
      <>
        <BackButton fallback="/tasks" />
        <TaskViewPlanMessage phase={plan.phase} onRetry={plan.refresh} />
      </>
    );
  }

  const { read, place, moment, actions } = plan;
  return <TaskViewPlan read={read} place={place} moment={moment} {...actions} />;
}
