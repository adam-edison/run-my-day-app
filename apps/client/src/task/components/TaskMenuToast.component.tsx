import { ClosableToast } from '../../layout/components/ClosableToast.component';
import type { TaskMenuToastProps } from '../step-split.domain';
import { UNDO_SPLIT_LABEL } from '../step-split.messages';
import { toTaskMenuNoticeText } from '../task.messages';
import { UndoToast } from './UndoToast.component';

export function TaskMenuToast({
  notice,
  calendarSettings,
  undoControls,
  onClose,
}: TaskMenuToastProps) {
  const message = notice === null ? null : toTaskMenuNoticeText(notice, calendarSettings);

  return notice?.type === 'split' ? (
    <UndoToast
      message={message}
      undoLabel={UNDO_SPLIT_LABEL}
      canUndo={undoControls.canUndo}
      onUndo={undoControls.onUndo}
      onClose={onClose}
    />
  ) : (
    <ClosableToast message={message} onClose={onClose} />
  );
}
