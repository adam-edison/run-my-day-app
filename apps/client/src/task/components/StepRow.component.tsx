import { formatEstimate } from '@run-my-day/core/task';
import { Text } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import type { StepRowProps } from '../step-list-row.domain';
import { RowTitle } from './RowTitle.component';
import { StepDoneCheckbox } from './StepDoneCheckbox.component';
import { StepRowFrame } from './StepRowFrame.component';
import { StepRowMarks } from './StepRowMarks.component';

export function StepRow({ row, list }: StepRowProps) {
  const styles = useStyles();
  const { step, index, groupKey, loopsText } = row;
  const { key, title, waitForDone } = step;
  const position = index + 1;
  const name = title.trim() === '' ? `step ${position}` : title.trim();
  const isDone = step.status === 'done';

  return (
    <StepRowFrame row={row} list={list} name={name} isDone={isDone} isInGroup={groupKey !== null}>
      <Text aria-hidden numberOfLines={1} pointerEvents="none" style={styles.number}>
        {position}
      </Text>
      <StepDoneCheckbox
        name={name}
        isDone={isDone}
        canMarkDone={list.canMarkDone}
        onPress={() => list.onOpenTimeSpent(key)}
      />
      <RowTitle label={`Step ${position}`} placeholder="Step title" value={title} />
      <StepRowMarks columns={list.columns} loopsText={loopsText} isWaiting={waitForDone} />
      <Text numberOfLines={1} pointerEvents="none" style={styles.length}>
        {formatEstimate(step.estimateSeconds)}
      </Text>
    </StepRowFrame>
  );
}

const useStyles = themedStyles(colors => ({
  number: {
    flexShrink: 0,
    minWidth: 15,
    marginLeft: -3,
    marginRight: 2,
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.caption,
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
  },
  length: {
    flexShrink: 0,
    minWidth: 46,
    color: colors.foreground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.caption,
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
  },
}));
