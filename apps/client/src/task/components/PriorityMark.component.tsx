import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import type { PriorityMarkProps } from '../priority.domain';
import { PRIORITY_MARKS } from '../task.messages';

export function PriorityMark({ priority }: PriorityMarkProps) {
  const styles = useStyles();
  const mark = PRIORITY_MARKS[priority];

  return (
    <View role="img" aria-label={mark.spoken} style={styles.mark}>
      <ThemedText style={[styles.text, styles[priority]]}>{mark.text}</ThemedText>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  mark: { flexShrink: 0 },
  text: { fontFamily: fontFamily.medium, fontSize: fontSize.caption },
  urgent: { color: colors.priorityUrgent },
  high: { color: colors.priorityHigh },
  medium: { color: colors.priorityMedium },
  low: { color: colors.priorityLow },
}));
