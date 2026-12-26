import Plus from 'lucide-react-native/icons/plus';
import { useContext } from 'react';
import { Platform, Pressable, Text } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import { AddLabelContext } from '../add-label.context';
import { CaptureContext } from '../capture.context';

export function CaptureButton() {
  const styles = useStyles();
  const colors = useThemeColors();
  const openCapture = useContext(CaptureContext);
  const addLabel = useContext(AddLabelContext);

  return (
    <Pressable role="button" aria-label={addLabel} style={styles.button} onPress={openCapture}>
      <Plus size={18} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
      <Text style={styles.label}>{addLabel === 'Add' ? 'Add' : 'Capture'}</Text>
      {Platform.OS === 'web' && <Text style={styles.keyHint}>C</Text>}
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 44,
    paddingLeft: 12,
    paddingRight: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.base,
    backgroundColor: colors.card,
  },
  label: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.label },
  keyHint: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.base,
    overflow: 'hidden',
    backgroundColor: colors.stripe,
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.keyHint,
  },
}));
