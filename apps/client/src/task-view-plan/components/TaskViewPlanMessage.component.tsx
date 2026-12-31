import { PageMessage } from '../../layout/components/PageMessage.component';
import { VIEW_DELETED_ELSEWHERE_MESSAGE } from '../../task-view/task-view.messages';
import type { TaskViewPlanMessageProps } from '../task-view-plan.domain';
import {
  PLAN_LOAD_FAILED_MESSAGE,
  PLAN_LOADING_MESSAGE,
  VIEW_NOT_FOUND_MESSAGE,
} from '../task-view-plan.messages';

export function TaskViewPlanMessage({ phase, onRetry }: TaskViewPlanMessageProps) {
  if (phase === 'loading') {
    return <PageMessage kind="loading" message={PLAN_LOADING_MESSAGE} />;
  }

  if (phase === 'loadFailed') {
    return <PageMessage kind="failed" message={PLAN_LOAD_FAILED_MESSAGE} onRetry={onRetry} />;
  }

  const isDeleted = phase === 'deletedElsewhere';
  const message = isDeleted ? VIEW_DELETED_ELSEWHERE_MESSAGE : VIEW_NOT_FOUND_MESSAGE;
  return <PageMessage kind="failed" message={message} />;
}
