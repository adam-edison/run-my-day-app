import { PageMessage } from '../../layout/components/PageMessage.component';
import type { PlanViewMessageProps } from '../plan-view.domain';
import {
  NEVER_READ_MESSAGE,
  SCHEDULE_LOAD_FAILED_MESSAGE,
  SCHEDULE_LOADING_MESSAGE,
} from '../plan-view.messages';

export function PlanViewMessage({ phase, onRetry }: PlanViewMessageProps) {
  if (phase === 'loading') {
    return <PageMessage kind="loading" message={SCHEDULE_LOADING_MESSAGE} />;
  }

  if (phase === 'neverRead') {
    return <PageMessage kind="empty" message={NEVER_READ_MESSAGE} />;
  }

  return <PageMessage kind="failed" message={SCHEDULE_LOAD_FAILED_MESSAGE} onRetry={onRetry} />;
}
