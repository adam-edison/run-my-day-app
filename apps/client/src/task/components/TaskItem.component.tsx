import { toStepCountText, toTaskEstimateText } from '@run-my-day/core/task';

import { View } from 'react-native';

import { CardSection } from '../../layout/components/CardSection.component';
import { spacing } from '../../theme/theme.domain';
import type { TaskItemProps } from '../task.domain';
import { TaskRow } from './TaskRow.component';

export function TaskItem({ task, indent }: TaskItemProps) {
  return (
    <CardSection position="middle" style={{ paddingTop: spacing.sm, marginLeft: indent }}>
      <View role="listitem">
        <TaskRow
          task={task}
          captionLines={[toStepCountText(task.steps), toTaskEstimateText(task.steps, task.groups)]}
        />
      </View>
    </CardSection>
  );
}
