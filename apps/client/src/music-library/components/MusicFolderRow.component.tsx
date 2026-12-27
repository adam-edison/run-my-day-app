import Folder from 'lucide-react-native/icons/folder';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize } from '../../theme/theme.domain';
import type { MusicFolderRowProps } from '../music-library.domain';
import { PROBLEM_TEXTS } from '../music-library.messages';
import { MusicLibraryButton } from './MusicLibraryButton.component';
import { IconSettingRow } from '../../layout/components/IconSettingRow.component';

export function MusicFolderRow({ folder, isDisabled, onRemove }: MusicFolderRowProps) {
  const styles = useStyles();

  return (
    <View role="listitem">
      <IconSettingRow icon={Folder} label={folder.name}>
        {folder.problem !== null && (
          <ThemedText variant="error" style={styles.problem}>
            {PROBLEM_TEXTS[folder.problem]}
          </ThemedText>
        )}
        <MusicLibraryButton
          title="Remove"
          label={`Remove ${folder.name}`}
          variant="plain"
          isDisabled={isDisabled}
          onPress={onRemove}
        />
      </IconSettingRow>
    </View>
  );
}

const useStyles = themedStyles(() => ({
  problem: { flexShrink: 0, fontSize: fontSize.label },
}));
