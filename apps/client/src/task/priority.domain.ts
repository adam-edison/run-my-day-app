import type { TaskPriority } from '@run-my-day/core/task';

import type { MenuAnchor } from '../layout/layout.domain';

export interface PriorityMark {
  text: string;
  spoken: string;
}

export interface PriorityMarkProps {
  priority: TaskPriority;
}

export interface PriorityFlagProps {
  priority: TaskPriority;
  size?: number;
}

export interface PriorityMenuProps {
  priority: TaskPriority;
  canEdit: boolean;
  onChangePriority: (priority: TaskPriority) => void;
}

export interface PriorityChoiceMenuProps {
  priority: TaskPriority;
  isOpen: boolean;
  anchor: MenuAnchor | null;
  onClose: () => void;
  onChangePriority: (priority: TaskPriority) => void;
}

export const PRIORITY_MENU_ORDER: TaskPriority[] = ['urgent', 'high', 'medium', 'low', 'none'];
