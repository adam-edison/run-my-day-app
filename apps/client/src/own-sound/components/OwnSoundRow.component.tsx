import Folder from 'lucide-react-native/icons/folder';
import Pencil from 'lucide-react-native/icons/pencil';
import Play from 'lucide-react-native/icons/play';
import Trash2 from 'lucide-react-native/icons/trash-2';
import { StyleSheet } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { WordButton } from '../../form/components/WordButton.component';
import { RowListItem } from '../../layout/components/RowListItem.component';
import { RowMenu } from '../../layout/components/RowMenu.component';
import type { OwnSoundRowProps } from '../own-sound-page.domain';
import { SoundName } from './SoundName.component';

export function OwnSoundRow({ ownSound, index, actions }: OwnSoundRowProps) {
  const { id, name, fileMilliseconds } = ownSound;
  const isMissing = fileMilliseconds === null;
  const fileActions = isMissing
    ? []
    : [{ label: 'Choose another file', icon: Folder, onPress: () => actions.chooseFile(id) }];
  const menuActions = [
    { label: 'Rename', icon: Pencil, onPress: () => actions.openRename(ownSound) },
    ...fileActions,
    { label: 'Remove', icon: Trash2, onPress: () => actions.openRemove(ownSound) },
  ];

  return (
    <RowListItem index={index} style={styles.row}>
      <SoundName name={name} isMissing={isMissing} />
      {isMissing ? (
        <WordButton
          text="Choose a file"
          label={`Choose a file for ${name}`}
          isStrong
          onPress={() => actions.chooseFile(id)}
        />
      ) : (
        <IconButton
          isInBar
          label={`Play ${name}`}
          icon={Play}
          onPress={() => actions.playSound(id)}
        />
      )}
      <RowMenu name={name} actions={menuActions} isInBar />
    </RowListItem>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingRight: 2 },
});
