import { Link } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import CircleAlert from 'lucide-react-native/icons/circle-alert';
import { Pressable } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import { toUnaddedCountText } from '../music-library.messages';

const rowHeight = 48;

export function UnaddedFilesLink({ fileCount }: { fileCount: number }) {
  const styles = useStyles();
  const { mutedForeground } = useThemeColors();
  const iconProps = { size: 18, color: mutedForeground, strokeWidth: iconStrokeWidth };

  return (
    <Link href="/settings/files-not-added" asChild>
      <Pressable style={styles.row}>
        <CircleAlert {...iconProps} aria-hidden />
        <ThemedText style={styles.text}>{toUnaddedCountText(fileCount)}</ThemedText>
        <ChevronRight {...iconProps} aria-hidden />
      </Pressable>
    </Link>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: rowHeight,
    paddingLeft: spacing.lg,
    paddingRight: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.base,
  },
  text: { flex: 1, fontFamily: fontFamily.medium },
}));
