import { PageMessage } from '../../layout/components/PageMessage.component';
import type { TaskListMessageProps } from '../task.domain';
import { TASK_LIST_MESSAGES } from '../task.messages';

export function TaskListMessage({ view, onRetry }: TaskListMessageProps) {
  if (view === 'loading') {
    return <PageMessage kind="loading" message={TASK_LIST_MESSAGES.loading} />;
  }

  if (view === 'loadFailed') {
    return <PageMessage kind="failed" message={TASK_LIST_MESSAGES.loadFailed} onRetry={onRetry} />;
  }

  return <PageMessage kind="empty" message={TASK_LIST_MESSAGES[view]} />;
}
