import { toTaskEstimateText } from '@run-my-day/core/task';

import { View } from 'react-native';

import { CardSection } from '../../layout/components/CardSection.component';
import { spacing } from '../../theme/theme.domain';
import type { TaskItemProps } from '../task.domain';
import { TaskRow } from './TaskRow.component';

export function TaskItem({ task, isFirst, indent }: TaskItemProps) {
  return (
    <CardSection
      position="middle"
      style={{ paddingTop: isFirst ? spacing.xl : spacing.sm, marginLeft: indent }}
    >
      <View role="listitem">
        <TaskRow task={task} caption={toTaskEstimateText(task.steps)} />
      </View>
    </CardSection>
  );
}
