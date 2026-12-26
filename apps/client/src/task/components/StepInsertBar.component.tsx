import X from 'lucide-react-native/icons/x';
import { Pressable, Text, View } from 'react-native';

import { useCloseRequest } from '../../layout/hooks/use-close-request.hook';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth } from '../../theme/theme.domain';
import type { StepInsertBarProps } from '../step.domain';

export function StepInsertBar({ onCancel }: StepInsertBarProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  useCloseRequest(true, onCancel);

  return (
    <View role="toolbar" aria-label="Insert a step" style={styles.bar}>
      <Text aria-live="polite" style={styles.status}>
        Tap where the new step goes.
      </Text>
      <Pressable role="button" style={styles.cancel} onPress={onCancel}>
        <X size={17} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
        <Text style={styles.cancelText}>Cancel</Text>
      </Pressable>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    paddingLeft: 15,
    paddingRight: 6,
  },
  status: {
    flex: 1,
    color: colors.foreground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.label,
  },
  cancel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 44,
    paddingHorizontal: 10,
  },
  cancelText: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.label },
}));
