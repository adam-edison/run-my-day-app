import { formatGroupEstimate, toGroupEstimateSeconds } from '@run-my-day/core/task';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import IterationCw from 'lucide-react-native/icons/iteration-cw';
import Layers from 'lucide-react-native/icons/layers';
import { Pressable, Text } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth } from '../../theme/theme.domain';
import { stepRowHeight, type StepGroupRowProps } from '../step-list-row.domain';
import { RowTitleField } from './RowTitleField.component';
import { StepRowButton } from './StepRowButton.component';
import { StepRowFrame } from './StepRowFrame.component';
import { StepRowMarks } from './StepRowMarks.component';

export function StepGroupRow({ row, list }: StepGroupRowProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { group, isOpen } = row;
  const { key, loopCount } = group;
  const { steps, stepActions } = list;
  const name = group.name.trim() === '' ? 'group' : group.name.trim();
  const rowName = list.mode === 'selecting' ? `group ${name}` : name;
  const loops = loopCount === 1 ? '1 loop' : `${loopCount} loops`;
  const estimateSeconds = toGroupEstimateSeconds(steps, { id: key, loopCount });
  const Arrow = isOpen ? ChevronDown : ChevronRight;

  return (
    <StepRowFrame
      row={row}
      list={list}
      name={rowName}
      isDone={false}
      isInGroup={false}
      actions={
        <>
          <StepRowButton
            label={`Change the loop count of ${name}, ${loops}`}
            text={`Loops ${loopCount}`}
            icon={IterationCw}
            onPress={() => list.onOpenLoops(key)}
          />
          <StepRowButton
            label={`Ungroup ${name}`}
            text="Ungroup"
            icon={Layers}
            onPress={() => stepActions.ungroup(key)}
          />
        </>
      }
    >
      <Pressable
        role="button"
        aria-label={isOpen ? `Collapse ${name}` : `Expand ${name}`}
        aria-expanded={isOpen}
        style={styles.arrow}
        onPress={() => list.onToggleGroupOpen(key)}
      >
        <Arrow size={16} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
      </Pressable>
      <RowTitleField
        label="Group name"
        placeholder="Group name"
        value={group.name}
        canEdit={list.mode === 'editing'}
        isStrong
        isFocusedAtStart={list.newKey === key}
        onFocus={() => list.onOpenRow(key)}
        onChange={value => stepActions.renameGroup(key, value)}
      />
      <StepRowMarks
        columns={list.columns}
        loopsText={loopCount > 1 ? String(loopCount) : ''}
        isWaiting={false}
      />
      <Text pointerEvents="none" style={styles.length}>
        {formatGroupEstimate(estimateSeconds)}
      </Text>
    </StepRowFrame>
  );
}

const useStyles = themedStyles(colors => ({
  arrow: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 28,
    height: stepRowHeight - 1,
    marginHorizontal: -4,
  },
  length: {
    minWidth: 46,
    color: colors.foreground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.caption,
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
  },
}));
