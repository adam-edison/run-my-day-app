import X from 'lucide-react-native/icons/x';
import { Pressable, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, spacing } from '../../theme/theme.domain';
import type { DialogHeaderProps } from '../layout.domain';

export function DialogHeader({
  title,
  header,
  isHidden = false,
  isBar = false,
  isDismissible,
  onClose,
}: DialogHeaderProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  if (isHidden) {
    return null;
  }

  return (
    <View style={[styles.header, isBar && styles.barHeader]}>
      {header === undefined ? (
        <ThemedText
          variant="sectionTitle"
          numberOfLines={isBar ? 1 : undefined}
          style={styles.title}
        >
          {title}
        </ThemedText>
      ) : (
        <View style={styles.title}>{header}</View>
      )}
      {isDismissible && (
        <Pressable
          role="button"
          aria-label="Close"
          style={[styles.close, isBar && styles.barClose]}
          onPress={onClose}
        >
          <X size={18} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
        </Pressable>
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  barHeader: {
    height: 48,
    paddingLeft: 15,
    paddingRight: 3,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  title: { flex: 1 },
  close: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 42,
    height: 44,
    marginVertical: -10,
    marginRight: -10,
  },
  barClose: { marginVertical: 0, marginRight: 0 },
}));
