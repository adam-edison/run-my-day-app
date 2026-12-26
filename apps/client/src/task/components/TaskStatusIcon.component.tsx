import type { TaskStatus } from '@run-my-day/core/task';
import Archive from 'lucide-react-native/icons/archive';
import Circle from 'lucide-react-native/icons/circle';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import CircleDotDashed from 'lucide-react-native/icons/circle-dot-dashed';
import CircleX from 'lucide-react-native/icons/circle-x';
import type { ComponentType } from 'react';

import type { IconProps } from '../../form/form.domain';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth, type ThemeColors } from '../../theme/theme.domain';
import type { TaskStatusIconProps } from '../task.domain';
import { ProgressCircle } from './ProgressCircle.component';

const SAMPLE_SHARE = 0.3;

const statusIcons: Record<Exclude<TaskStatus, 'started'>, ComponentType<IconProps>> = {
  inbox: CircleDotDashed,
  ready: Circle,
  done: CircleCheck,
  canceled: CircleX,
  archived: Archive,
};

const statusColors: Record<TaskStatus, keyof ThemeColors> = {
  inbox: 'mutedForeground',
  ready: 'mutedForeground',
  started: 'mutedForeground',
  done: 'foreground',
  canceled: 'mutedForeground',
  archived: 'mutedForeground',
};

export function TaskStatusIcon({
  status,
  size = 16,
  shareDone = SAMPLE_SHARE,
}: TaskStatusIconProps) {
  const colors = useThemeColors();
  const color = colors[statusColors[status]];

  if (status === 'started') {
    return <ProgressCircle size={size} shareDone={shareDone} color={color} />;
  }

  const Icon = statusIcons[status];

  return <Icon size={size} color={color} strokeWidth={iconStrokeWidth} aria-hidden />;
}
