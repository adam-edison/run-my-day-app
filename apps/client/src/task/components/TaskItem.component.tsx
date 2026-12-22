import { View } from 'react-native';

import { CardSection } from '../../layout/components/CardSection.component';
import { spacing } from '../../theme/theme.domain';
import type { TaskItemProps } from '../task-row.domain';
import { TaskRow } from './TaskRow.component';

export function TaskItem({ task, indent }: TaskItemProps) {
  return (
    <CardSection position="middle" style={{ paddingTop: spacing.sm, marginLeft: indent }}>
      <View role="listitem">
        <TaskRow task={task} />
      </View>
    </CardSection>
  );
}
