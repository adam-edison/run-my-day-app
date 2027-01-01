import type { DueCalendarSettings } from '@run-my-day/core/due-dialog';
import type { TaskMenuNotice } from '@run-my-day/core/task-menu';

import type { UndoControls } from '../form/editor.domain';

export interface UndoToastProps {
  message: string | null;
  undoLabel: string;
  canUndo: boolean;
  onUndo: () => void;
  onClose: () => void;
}

export interface TaskMenuToastProps {
  notice: TaskMenuNotice | null;
  calendarSettings: DueCalendarSettings;
  undoControls: Pick<UndoControls, 'canUndo' | 'onUndo'>;
  onClose: () => void;
}
