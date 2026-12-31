import { useState } from 'react';

import { AddFormFrame } from '../../form/components/AddFormFrame.component';
import { SaveStatus } from '../../form/components/SaveStatus.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { NewPlaylistDialogProps } from '../playlist.domain';

export function NewPlaylistDialog({
  isOpen,
  name,
  nameError,
  saveError,
  isSaving,
  addedName,
  onChangeName,
  onAdd,
  onAddNext,
  onClose,
}: NewPlaylistDialogProps) {
  const styles = useStyles();
  const [isShown, setIsShown] = useState(false);

  return (
    <Dialog
      title="New playlist"
      isOpen={isOpen}
      isDismissible={!isSaving}
      isHeaderHidden
      isUnpadded
      isNearTop
      onShow={() => setIsShown(true)}
      onDismiss={() => setIsShown(false)}
      onClose={onClose}
    >
      <ThemedText role="heading" aria-level={2} style={styles.heading}>
        New playlist
      </ThemedText>
      <AddFormFrame
        fieldLabel="Playlist name"
        placeholder="Name a playlist"
        addLabel="Add playlist"
        isShown={isShown}
        title={name}
        titleError={nameError}
        isSaving={isSaving}
        addedName={addedName}
        canAddWithoutTitle
        footer={
          <SaveStatus isSaving={isSaving} savingMessage="Adding playlist…" saveError={saveError} />
        }
        onChangeTitle={onChangeName}
        onClear={() => onChangeName('')}
        onAdd={onAdd}
        onAddNext={onAddNext}
      />
    </Dialog>
  );
}

const useStyles = themedStyles(colors => ({
  heading: {
    paddingTop: 14,
    paddingHorizontal: 16,
    color: colors.mutedForeground,
    fontFamily: fontFamily.semibold,
    fontSize: 14,
  },
}));
