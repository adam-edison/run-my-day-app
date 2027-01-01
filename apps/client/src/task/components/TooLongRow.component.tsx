import { formatEstimate } from '@run-my-day/core/task';
import { Link } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { rowMinHeight } from '../../theme/theme.domain';
import type { TooLongRowProps } from '../task.domain';
import { toTooLongRowLabel } from '../limit-parts.messages';
import { OverduePill } from './OverduePill.component';

const stepIndent = 48;

export function TooLongRow({ step, onSplit }: TooLongRowProps) {
  const styles = useStyles();
  const { taskId, stepId, stepTitle, estimateSeconds } = step;

  return (
    <View role="listitem" style={styles.row}>
      <Link
        href={{ pathname: '/tasks/[id]/steps/[step]', params: { id: taskId, step: stepId } }}
        asChild
      >
        <Pressable aria-label={toTooLongRowLabel(step)} style={styles.link}>
          <ThemedText numberOfLines={2} style={styles.title}>
            {stepTitle}
          </ThemedText>
          <OverduePill text={formatEstimate(estimateSeconds)} />
        </Pressable>
      </Link>
      <Button title="Split" aria-label={`Split ${stepTitle}`} size="small" onPress={onSplit} />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    height: rowMinHeight,
    paddingRight: 11,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  link: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
    height: '100%',
    paddingLeft: stepIndent,
    paddingRight: 12,
  },
  title: { flex: 1, minWidth: 0, lineHeight: 20 },
}));
