import { Text, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, radius, spacing } from '../../theme/theme.domain';
import type { ToastProps } from '../screen.domain';

export function Toast({ message, children }: ToastProps) {
  const styles = useStyles();

  return (
    <View role="status" aria-live="polite">
      {message !== null && (
        <View style={styles.row}>
          <View style={styles.toast}>
            <Text style={styles.message}>{message}</Text>
            {children}
          </View>
        </View>
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: { paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 42,
    paddingLeft: 14,
    paddingRight: 4,
    borderWidth: 1,
    borderColor: colors.toastEdge,
    borderRadius: radius.base,
    backgroundColor: colors.toast,
  },
  message: {
    flex: 1,
    paddingVertical: 5,
    color: colors.onToast,
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 18,
  },
}));
