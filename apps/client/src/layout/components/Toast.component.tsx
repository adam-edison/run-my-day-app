import { Text, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, radius } from '../../theme/theme.domain';
import type { ToastProps } from '../layout.domain';

export function Toast({ message, children }: ToastProps) {
  const styles = useStyles();

  return (
    <View role="status" aria-live="polite" pointerEvents="box-none">
      {message !== null && (
        <View style={styles.toast}>
          <Text style={styles.message}>{message}</Text>
          {children}
        </View>
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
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
