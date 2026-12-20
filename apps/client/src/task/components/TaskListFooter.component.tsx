import { CardSection } from '../../layout/components/CardSection.component';
import { spacing } from '../../theme/theme.domain';
import type { TaskListFooterProps } from '../task.domain';
import { TaskList } from './TaskList.component';

export function TaskListFooter({ view, indent, onRetry }: TaskListFooterProps) {
  return (
    <CardSection
      position="bottom"
      style={{ paddingTop: view === 'tasks' ? 0 : spacing.xl, marginLeft: indent }}
    >
      <TaskList view={view} onRetry={onRetry} />
    </CardSection>
  );
}
