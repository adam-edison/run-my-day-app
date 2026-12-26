import Folder from 'lucide-react-native/icons/folder';

import { RowListItem } from '../../layout/components/RowListItem.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, iconStrokeWidth, spacing } from '../../theme/theme.domain';
import type { MusicFolderRowProps } from '../music-library.domain';
import { PROBLEM_TEXTS } from '../music-library.messages';
import { MusicLibraryButton } from './MusicLibraryButton.component';

export function MusicFolderRow({ folder, index, isDisabled, onRemove }: MusicFolderRowProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <RowListItem index={index} style={styles.row}>
      <Folder size={18} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
      <ThemedText numberOfLines={1} style={styles.name}>
        {folder.name}
      </ThemedText>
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
    </RowListItem>
  );
}

const useStyles = themedStyles(() => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingRight: spacing.xs },
  name: { flex: 1, minWidth: 0 },
  problem: { fontSize: fontSize.caption },
}));
