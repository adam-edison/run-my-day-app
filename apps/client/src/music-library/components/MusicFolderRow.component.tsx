import Folder from 'lucide-react-native/icons/folder';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { MusicFolderRowProps } from '../music-library.domain';
import { PROBLEM_TEXTS } from '../music-library.messages';
import { MusicLibraryButton } from './MusicLibraryButton.component';

const rowHeight = 52;

export function MusicFolderRow({ folder, isDisabled, onRemove }: MusicFolderRowProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <View role="listitem" style={styles.row}>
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
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: rowHeight,
    paddingLeft: spacing.lg,
    paddingRight: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
  },
  name: { flex: 1, minWidth: 0 },
  problem: { fontSize: fontSize.caption },
}));
