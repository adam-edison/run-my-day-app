import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, spacing } from '../../theme/theme.domain';
import type { PriorityMarkProps } from '../priority.domain';
import { PRIORITY_MARKS } from '../task.messages';
import { PriorityFlag } from './PriorityFlag.component';

export function PriorityMark({ priority }: PriorityMarkProps) {
  const styles = useStyles();
  const mark = PRIORITY_MARKS[priority];

  return (
    <View role="img" aria-label={mark.spoken} style={styles.mark}>
      <PriorityFlag priority={priority} size={13} />
      {mark.text !== '' && <ThemedText style={styles.text}>{mark.text}</ThemedText>}
    </View>
  );
}

const useStyles = themedStyles(() => ({
  mark: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexShrink: 0 },
  text: { fontFamily: fontFamily.medium, fontSize: fontSize.caption },
}));
