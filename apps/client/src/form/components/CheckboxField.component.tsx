import { Pressable, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, spacing } from '../../theme/theme.domain';
import type { CheckboxFieldProps } from '../form.domain';
import { TickBox } from './TickBox.component';

export function CheckboxField({ label, hint, isChecked, isDisabled, onPress }: CheckboxFieldProps) {
  const styles = useStyles();

  return (
    <View style={styles.field}>
      <Pressable
        role="checkbox"
        aria-label={label}
        aria-checked={isChecked}
        disabled={isDisabled}
        style={[styles.row, isDisabled && styles.disabledRow]}
        onPress={onPress}
      >
        <View style={styles.box}>
          <TickBox isChecked={isChecked} />
        </View>
        <ThemedText style={styles.label}>{label}</ThemedText>
      </Pressable>
      <ThemedText variant="muted">{hint}</ThemedText>
    </View>
  );
}

const useStyles = themedStyles(() => ({
  field: { gap: spacing.xxs },
  row: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', minHeight: 36 },
  disabledRow: { opacity: 0.42 },
  box: { alignItems: 'center', justifyContent: 'center', width: 28 },
  label: { fontFamily: fontFamily.medium },
}));
