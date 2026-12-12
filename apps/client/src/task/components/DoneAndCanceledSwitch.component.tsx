import { Switch, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { DoneAndCanceledSwitchProps } from '../task.domain';

const LABEL = 'Show Done and Canceled tasks';

export function DoneAndCanceledSwitch({ isOn, onChange }: DoneAndCanceledSwitchProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <View style={styles.row}>
      <Switch
        aria-label={LABEL}
        value={isOn}
        trackColor={{ false: colors.input, true: colors.primary }}
        thumbColor={colors.card}
        onValueChange={onChange}
      />
      <ThemedText variant="muted">{LABEL}</ThemedText>
    </View>
  );
}

const useStyles = themedStyles(() => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
}));
