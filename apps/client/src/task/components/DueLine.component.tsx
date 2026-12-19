import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, spacing } from '../../theme/theme.domain';
import type { DueLineProps } from '../task.domain';
import { OverduePill } from './OverduePill.component';
import { RepeatLabel } from './RepeatLabel.component';

export function DueLine({ dueText, isOverdue, repeatText }: DueLineProps) {
  const styles = useStyles();
  const label = isOverdue ? `${dueText}, overdue` : dueText;

  return (
    <View style={styles.line}>
      <View role="img" aria-label={label}>
        {isOverdue ? (
          <OverduePill text={dueText} />
        ) : (
          <ThemedText style={styles.date}>{dueText}</ThemedText>
        )}
      </View>
      {repeatText !== null && <RepeatLabel repeatText={repeatText} />}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexShrink: 1 },
  date: { color: colors.accentForeground, fontSize: fontSize.caption },
}));
