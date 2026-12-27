import type { TaskMenuChange, TaskMenuChoices, TaskMenuShortcut } from '@run-my-day/core/task-menu';
import type { ComponentType } from 'react';

import type { IconProps } from '../form/form.domain';

export interface TaskMenuProps {
  title: string;
  isOpen: boolean;
  choices: TaskMenuChoices;
  onChoose: (change: TaskMenuChange) => void;
  onPickDate: () => void;
  onClose: () => void;
}

interface TaskMenuShortcutLabel {
  label: string;
  icon: ComponentType<IconProps>;
}

export type TaskMenuShortcutLabels = Record<TaskMenuShortcut, TaskMenuShortcutLabel>;
