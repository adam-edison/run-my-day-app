import { View } from 'react-native';

import { usePickedSound } from '../../announcement/hooks/use-picked-sound.hook';
import { useAppClients } from '../../app.context';
import { AddRowButton } from '../../form/components/AddRowButton.component';
import { DeleteConfirmation } from '../../form/components/DeleteConfirmation.component';
import { PageMessage } from '../../layout/components/PageMessage.component';
import { PageNote } from '../../layout/components/PageNote.component';
import { useOwnSounds } from '../hooks/use-own-sounds.hook';
import { useRemoveSound } from '../hooks/use-remove-sound.hook';
import { useRenameSound } from '../hooks/use-rename-sound.hook';
import type { OwnSoundActions } from '../own-sound-page.domain';
import { toTriedOwnSound } from '../start-sound-files.helpers';
import { OwnSoundRow } from './OwnSoundRow.component';
import { RenameSoundDialog } from './RenameSoundDialog.component';

export function SoundsScreen() {
  const { ownSoundApi, announcementPlayer } = useAppClients();
  const ownSounds = useOwnSounds();
  const pickSound = usePickedSound();
  const rename = useRenameSound();
  const removal = useRemoveSound();

  if (ownSounds === null) {
    return <PageMessage kind="loading" message="Loading your sounds…" />;
  }

  const actions: OwnSoundActions = {
    playSound: id => {
      const played = toTriedOwnSound(id);
      announcementPlayer.tryOut(played);
    },
    chooseFile: id => void pickSound(file => ownSoundApi.saveSoundFile(id, file)),
    openRename: rename.open,
    openRemove: ownSound => void removal.open(ownSound),
  };
  const { signal } = new AbortController();

  return (
    <>
      {ownSounds.length === 0 ? (
        <PageNote>Add a sound file to play it when a step starts.</PageNote>
      ) : (
        <View role="list" aria-label="Sounds">
          {ownSounds.map((ownSound, index) => (
            <OwnSoundRow key={ownSound.id} ownSound={ownSound} index={index} actions={actions} />
          ))}
        </View>
      )}
      <AddRowButton
        label="Add a sound file"
        canAdd
        onPress={() => void pickSound(file => ownSoundApi.addOwnSound(file, signal))}
      />
      <RenameSoundDialog {...rename.dialogProps} />
      <DeleteConfirmation
        {...removal.dialogProps}
        actionTitle="Remove"
        busyTitle="Removing…"
        isDeleting={false}
        onConfirm={() => void removal.dialogProps.onConfirm()}
      />
    </>
  );
}
