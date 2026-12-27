import X from 'lucide-react-native/icons/x';
import { Pressable } from 'react-native';

import { Toast } from '../../layout/components/Toast.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { ClosableToastProps } from '../completion.domain';

export function ClosableToast({ message, onClose, children }: ClosableToastProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <Toast message={message}>
      {children}
      <Pressable role="button" aria-label="Close" style={styles.button} onPress={onClose}>
        <X size={17} color={colors.onToast} strokeWidth={iconStrokeWidth} aria-hidden />
      </Pressable>
    </Toast>
  );
}

const useStyles = themedStyles(() => ({
  button: { alignItems: 'center', justifyContent: 'center', width: 42, height: 42 },
}));
