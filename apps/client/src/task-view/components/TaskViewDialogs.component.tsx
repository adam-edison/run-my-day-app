import { DeleteConfirmation } from '../../form/components/DeleteConfirmation.component';
import { LabelDialogs } from '../../label/components/LabelDialogs.component';
import type { TaskViewDialogsProps } from '../task-view.domain';
import { RenameViewDialog } from './RenameViewDialog.component';
import { SaveViewDialog } from './SaveViewDialog.component';

export function TaskViewDialogs({
  saveViewProps,
  renameViewProps,
  deleteViewProps,
  labelDialogsProps,
}: TaskViewDialogsProps) {
  return (
    <>
      <SaveViewDialog save={saveViewProps} />
      <RenameViewDialog rename={renameViewProps} />
      <DeleteConfirmation title="Delete this view?" {...deleteViewProps} />
      <LabelDialogs {...labelDialogsProps} />
    </>
  );
}
