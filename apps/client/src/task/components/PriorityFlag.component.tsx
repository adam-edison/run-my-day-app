import type { TaskPriority } from '@run-my-day/core/task';
import Flag from 'lucide-react-native/icons/flag';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth, type ThemeColors } from '../../theme/theme.domain';
import type { PriorityFlagProps } from '../priority.domain';

const flagColors: Record<TaskPriority, keyof ThemeColors> = {
  urgent: 'priorityUrgent',
  high: 'priorityHigh',
  medium: 'priorityMedium',
  low: 'priorityLow',
  none: 'mutedForeground',
};

export function PriorityFlag({ priority, size = 16 }: PriorityFlagProps) {
  const colors = useThemeColors();
  const color = colors[flagColors[priority]];

  return (
    <Flag
      size={size}
      color={priority === 'high' ? colors.priorityHighOutline : color}
      fill={priority === 'none' ? 'none' : color}
      strokeWidth={iconStrokeWidth}
      aria-hidden
    />
  );
}
