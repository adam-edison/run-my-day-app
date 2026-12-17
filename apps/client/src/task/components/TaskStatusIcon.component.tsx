import type { TaskStatus } from '@run-my-day/core/task';
import Archive from 'lucide-react-native/icons/archive';
import Circle from 'lucide-react-native/icons/circle';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import CircleDashed from 'lucide-react-native/icons/circle-dashed';
import CircleDotDashed from 'lucide-react-native/icons/circle-dot-dashed';
import CircleX from 'lucide-react-native/icons/circle-x';
import Contrast from 'lucide-react-native/icons/contrast';
import type { ComponentType } from 'react';

import type { IconProps } from '../../form/form.domain';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth, type ThemeColors } from '../../theme/theme.domain';
import type { TaskStatusIconProps } from '../task.domain';

const statusIcons: Record<TaskStatus, ComponentType<IconProps>> = {
  inbox: CircleDotDashed,
  backlog: CircleDashed,
  ready: Circle,
  started: Contrast,
  done: CircleCheck,
  canceled: CircleX,
  archived: Archive,
};

const statusColors: Record<TaskStatus, keyof ThemeColors> = {
  inbox: 'mutedForeground',
  backlog: 'mutedForeground',
  ready: 'foreground',
  started: 'primary',
  done: 'accentForeground',
  canceled: 'mutedForeground',
  archived: 'mutedForeground',
};

export function TaskStatusIcon({ status, size = 16 }: TaskStatusIconProps) {
  const colors = useThemeColors();
  const Icon = statusIcons[status];

  return (
    <Icon
      size={size}
      color={colors[statusColors[status]]}
      strokeWidth={iconStrokeWidth}
      aria-hidden
    />
  );
}
