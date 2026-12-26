import { formatEstimate } from '@run-my-day/core/task';
import Hourglass from 'lucide-react-native/icons/hourglass';
import { Pressable, Text } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import type { StepRowProps } from '../step-list-row.domain';
import { RowTitleField } from './RowTitleField.component';
import { StepDoneCheckbox } from './StepDoneCheckbox.component';
import { StepLoopsButton } from './StepLoopsButton.component';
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

  return (
    <StepRowFrame
      row={row}
      list={list}
      name={name}
      isDone={isDone}
      isInGroup={groupKey !== null}
      actions={
        <>
          <StepLoopsButton
            name={name}
            loopCount={loopCount}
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
      <Text aria-hidden numberOfLines={1} pointerEvents="none" style={styles.number}>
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
          <Text numberOfLines={1} style={styles.length}>
            {estimate}
          </Text>
        </Pressable>
      ) : (
        <Text numberOfLines={1} pointerEvents="none" style={styles.length}>
          {estimate}
        </Text>
      )}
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
  lengthButton: { flexShrink: 0, justifyContent: 'center', height: 34 },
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
