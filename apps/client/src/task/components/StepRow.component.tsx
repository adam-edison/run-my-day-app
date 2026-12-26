import { formatEstimate } from '@run-my-day/core/task';
import Hourglass from 'lucide-react-native/icons/hourglass';
import IterationCw from 'lucide-react-native/icons/iteration-cw';
import { Pressable, Text } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import type { StepRowProps } from '../step-list-row.domain';
import { RowTitleField } from './RowTitleField.component';
import { StepDoneCheckbox } from './StepDoneCheckbox.component';
import { StepRowButton } from './StepRowButton.component';
import { StepRowFrame } from './StepRowFrame.component';
import { StepRowMarks } from './StepRowMarks.component';

export function StepRow({ row, list }: StepRowProps) {
  const styles = useStyles();
  const { step, index, groupKey, loopsText } = row;
  const { key, title, loopCount, waitForDone } = step;
  const { stepActions } = list;
  const position = index + 1;
  const name = title.trim() === '' ? `step ${position}` : title.trim();
  const isDone = step.status === 'done';
  const canChange = list.mode === 'editing' && !isDone;
  const estimate = formatEstimate(step.estimateSeconds);
  const loops = loopCount === 1 ? '1 loop' : `${loopCount} loops`;

  return (
    <StepRowFrame
      row={row}
      list={list}
      name={name}
      isDone={isDone}
      isInGroup={groupKey !== null}
      actions={
        <>
          <StepRowButton
            label={`Change the loop count of ${name}, ${loops}`}
            text={`Loops ${loopCount}`}
            icon={IterationCw}
            onPress={() => list.onOpenLoops(key)}
          />
          <StepRowButton
            label="Wait for done"
            text="Wait for done"
            icon={Hourglass}
            isPressed={waitForDone}
            onPress={() => stepActions.changeStepWaitForDone(key, !waitForDone)}
          />
        </>
      }
    >
      <Text aria-hidden pointerEvents="none" style={styles.number}>
        {position}
      </Text>
      <StepDoneCheckbox
        name={name}
        isDone={isDone}
        canMarkDone={list.canMarkDone}
        onPress={() => list.onOpenTimeSpent(key)}
      />
      <RowTitleField
        label={`Step ${position}`}
        placeholder="Step title"
        value={title}
        canEdit={canChange}
        isFocusedAtStart={list.newKey === key}
        onFocus={() => list.onOpenRow(key)}
        onChange={value => stepActions.renameStep(key, value)}
      />
      <StepRowMarks columns={list.columns} loopsText={loopsText} isWaiting={waitForDone} />
      {canChange ? (
        <Pressable
          role="button"
          aria-label={`Change the length of ${name}, ${estimate}`}
          hitSlop={{ top: 4, bottom: 4 }}
          style={styles.lengthButton}
          onPress={() => list.onOpenEstimate(key)}
        >
          <Text style={styles.length}>{estimate}</Text>
        </Pressable>
      ) : (
        <Text pointerEvents="none" style={styles.length}>
          {estimate}
        </Text>
      )}
    </StepRowFrame>
  );
}

const useStyles = themedStyles(colors => ({
  number: {
    minWidth: 12,
    marginRight: 2,
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.caption,
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
  },
  lengthButton: { justifyContent: 'center', height: 34 },
  length: {
    minWidth: 46,
    color: colors.foreground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.caption,
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
  },
}));
