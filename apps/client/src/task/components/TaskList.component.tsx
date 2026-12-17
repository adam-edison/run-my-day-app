import { ThemedText } from '../../theme/components/ThemedText.component';

import type { TaskListProps } from '../task.domain';
import { TaskItems } from './TaskItems.component';
import { TaskLoadFailure } from './TaskLoadFailure.component';

export function TaskList({ view, tasks, onRetry }: TaskListProps) {
  if (view === 'loading') {
    return <ThemedText aria-live="polite">Loading your tasks…</ThemedText>;
  }

  if (view === 'loadFailed') {
    return <TaskLoadFailure onRetry={onRetry} />;
  }

  if (view === 'empty') {
    return <ThemedText aria-live="polite">No tasks yet.</ThemedText>;
  }

  if (view === 'allHidden') {
    return <ThemedText aria-live="polite">Every task is Done or Canceled.</ThemedText>;
  }

  if (view === 'allInInbox') {
    return <ThemedText aria-live="polite">Every task is in the Inbox.</ThemedText>;
  }

  if (view === 'allInInboxOrFinished') {
    return (
      <ThemedText aria-live="polite">Every task is in the Inbox, Done, or Canceled.</ThemedText>
    );
  }

  if (view === 'noMatch') {
    return <ThemedText aria-live="polite">No tasks match.</ThemedText>;
  }

  return <TaskItems tasks={tasks} />;
}
