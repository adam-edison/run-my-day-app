import { Text } from 'react-native';

import type { TaskListProps } from '../task.domain';
import { TaskItems } from './TaskItems.component';
import { TaskLoadFailure } from './TaskLoadFailure.component';

export function TaskList({ view, tasks, onRetry }: TaskListProps) {
  if (view === 'loading') {
    return <Text aria-live="polite">Loading your tasks…</Text>;
  }

  if (view === 'loadFailed') {
    return <TaskLoadFailure onRetry={onRetry} />;
  }

  if (view === 'empty') {
    return <Text aria-live="polite">No tasks yet.</Text>;
  }

  return <TaskItems tasks={tasks} />;
}
