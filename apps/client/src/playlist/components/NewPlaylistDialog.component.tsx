import { useState } from 'react';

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
  const [isShown, setIsShown] = useState(false);

  return (
    <Dialog
      title="New playlist"
      isOpen={isOpen}
      isDismissible={!isSaving}
      isNearTop
      onShow={() => setIsShown(true)}
      onDismiss={() => setIsShown(false)}
      onClose={onClose}
    >
      <AddFormFrame
        fieldLabel="Playlist name"
        placeholder="Name a playlist"
        addLabel="Add playlist"
        isShown={isShown}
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
