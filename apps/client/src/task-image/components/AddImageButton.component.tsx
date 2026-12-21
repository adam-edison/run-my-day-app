import ImagePlus from 'lucide-react-native/icons/image-plus';
import { Pressable, Text } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { AddImageButtonProps } from '../task-image.domain';
import { ADD_IMAGE_TEXTS } from '../task-image.messages';

export function AddImageButton({ isUploading, isFullWidth = false, onPress }: AddImageButtonProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const title = isUploading ? ADD_IMAGE_TEXTS.busyTitle : ADD_IMAGE_TEXTS.title;
  const iconColor = isUploading ? colors.mutedForeground : colors.foreground;

  return (
    <Pressable
      role="button"
      aria-busy={isUploading}
      disabled={isUploading}
      style={[styles.button, isFullWidth ? styles.fullWidth : styles.compact]}
      onPress={onPress}
    >
      <ImagePlus size={18} color={iconColor} strokeWidth={iconStrokeWidth} aria-hidden />
      <Text style={[styles.title, isFullWidth && styles.fullWidthTitle, { color: iconColor }]}>
        {title}
      </Text>
    </Pressable>
  );
}

const useStyles = themedStyles((colors, sizes) => ({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
  },
  compact: { minHeight: 36, paddingHorizontal: spacing.md },
  fullWidth: { flex: 1, minHeight: sizes.buttonHeight, paddingHorizontal: spacing.md },
  title: { fontFamily: fontFamily.medium, fontSize: fontSize.caption },
  fullWidthTitle: { fontSize: fontSize.button },
}));
