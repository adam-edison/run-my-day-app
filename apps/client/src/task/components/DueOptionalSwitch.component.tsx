import { Switch, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, spacing } from '../../theme/theme.domain';
import type { DueOptionalSwitchProps } from '../due.domain';

export function DueOptionalSwitch({
  isOptional,
  canEdit,
  onChangeOptional,
}: DueOptionalSwitchProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <View style={styles.row}>
      <ThemedText numberOfLines={1} style={styles.text}>
        <ThemedText style={styles.label}>Optional</ThemedText>
        <ThemedText variant="muted"> · never overdue</ThemedText>
      </ThemedText>
      <Switch
        aria-label="Optional"
        value={isOptional}
        disabled={!canEdit}
        trackColor={{ false: colors.input, true: colors.primary }}
        thumbColor={colors.card}
        onValueChange={onChangeOptional}
      />
    </View>
  );
}

const useStyles = themedStyles(() => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  text: { flex: 1, minWidth: 0 },
  label: { fontFamily: fontFamily.medium },
}));
