import { ActivityIndicator, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { PageMessageProps } from '../layout.domain';

export function PageMessage({ kind, message, onRetry }: PageMessageProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const spokenProps =
    kind === 'failed' ? ({ role: 'alert' } as const) : ({ 'aria-live': 'polite' } as const);

  return (
    <View style={styles.page}>
      {kind === 'loading' && <ActivityIndicator size={26} color={colors.primary} />}
      <ThemedText {...spokenProps} variant="muted" style={styles.message}>
        {message}
      </ThemedText>
      {onRetry !== undefined && <Button title="Try again" onPress={onRetry} />}
    </View>
  );
}

const useStyles = themedStyles(() => ({
  page: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingHorizontal: 30,
    paddingVertical: 40,
  },
  message: { textAlign: 'center', fontSize: 15.5, lineHeight: 22 },
}));
