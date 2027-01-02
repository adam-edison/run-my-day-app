import { formatGroupEstimate, toGroupEstimateSeconds } from '@run-my-day/core/task';
import { toEstimatedGroups } from '@run-my-day/core/task-editor';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { Pressable, Text } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth } from '../../theme/theme.domain';
import { stepRowHeight, type StepGroupRowProps } from '../step-list-row.domain';
import { NotAllowedSign } from './NotAllowedSign.component';
import { RowTitle } from './RowTitle.component';
import { StepRowFrame } from './StepRowFrame.component';
import { StepRowMarks } from './StepRowMarks.component';

export function StepGroupRow({ row, list }: StepGroupRowProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { group, isOpen } = row;
  const { key, loopCount } = group;
  const name = group.name.trim() === '' ? 'group' : group.name.trim();
  const rowName = list.mode === 'selecting' ? `group ${name}` : name;
  const groups = toEstimatedGroups(list.groups);
  const estimateSeconds = toGroupEstimateSeconds(list.steps, groups, { id: key, loopCount });
  const isRefused = list.dragged?.key === key && list.dragged.target === null;
  const Arrow = isOpen ? ChevronDown : ChevronRight;

  return (
    <StepRowFrame row={row} list={list} name={rowName} isDone={false}>
      <Pressable
        role="button"
        aria-label={isOpen ? `Collapse ${name}` : `Expand ${name}`}
        aria-expanded={isOpen}
        style={styles.arrow}
        onPress={() => list.onToggleGroupOpen(key)}
      >
        <Arrow size={16} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
      </Pressable>
      <RowTitle label="Group name" placeholder="Group name" value={group.name} isStrong />
      {isRefused && <NotAllowedSign />}
      <StepRowMarks
        columns={list.columns}
        loopsText={loopCount > 1 ? String(loopCount) : ''}
        isWaiting={false}
      />
      <Text numberOfLines={1} pointerEvents="none" style={styles.length}>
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
    flexShrink: 0,
    minWidth: 46,
    color: colors.foreground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.caption,
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
  },
}));
