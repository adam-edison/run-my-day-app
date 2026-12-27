import { AddFormFrame } from '../../form/components/AddFormFrame.component';
import { SaveStatus } from '../../form/components/SaveStatus.component';
import { Dialog } from '../../layout/components/Dialog.component';
import type { NewPlaylistDialogProps } from '../playlist.domain';

export function NewPlaylistDialog({
  isOpen,
  name,
  nameError,
  saveError,
  isSaving,
  onChangeName,
  onAdd,
  onClose,
}: NewPlaylistDialogProps) {
  return (
    <Dialog
      title="New playlist"
      isOpen={isOpen}
      isDismissible={!isSaving}
      isNearTop
      onClose={onClose}
    >
      <AddFormFrame
        fieldLabel="Playlist name"
        placeholder="Name a playlist"
        addLabel="Add playlist"
        isShown={isOpen}
        title={name}
        titleError={nameError}
        isSaving={isSaving}
        canAddWithoutTitle
        footer={
          <SaveStatus isSaving={isSaving} savingMessage="Adding playlist…" saveError={saveError} />
        }
        onChangeTitle={onChangeName}
        onClear={() => onChangeName('')}
        onAdd={onAdd}
      />
    </Dialog>
  );
}
