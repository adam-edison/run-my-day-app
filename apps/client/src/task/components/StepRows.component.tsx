import { toGroupEstimateSeconds } from '@run-my-day/core/task';
import { toStepSegments } from '@run-my-day/core/task-editor';
import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import type { StepRowsProps } from '../step.domain';
import { StepGroupRow } from './StepGroupRow.component';
import { StepSegmentRows } from './StepSegmentRows.component';

export function StepRows({ steps, groups, list, onOpenGroupLoops }: StepRowsProps) {
  const styles = useStyles();
  const { canEditSteps, isSelecting, selectedKeys, stepActions } = list;

  return (
    <View style={styles.segments}>
      {toStepSegments(steps).map(segment => {
        const group = groups.find(candidate => candidate.key === segment.groupKey);
        const rows = <StepSegmentRows segment={segment} stepCount={steps.length} list={list} />;
        if (group === undefined) {
          return <View key={segment.start}>{rows}</View>;
        }
        return (
          <View key={group.key} style={styles.box} role="group" aria-label={`Group ${group.name}`}>
            <StepGroupRow
              group={group}
              estimateSeconds={toGroupEstimateSeconds(steps, {
                id: group.key,
                loopCount: group.loopCount,
              })}
              canEdit={canEditSteps}
              isSelected={selectedKeys.includes(group.key)}
              onToggleSelected={isSelecting ? stepActions.toggleStep : null}
              onRename={stepActions.renameGroup}
              onOpenLoops={onOpenGroupLoops}
            />
            <View style={styles.inside}>{rows}</View>
          </View>
        );
      })}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  segments: { gap: spacing.sm },
  box: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.mutedForeground,
    borderRadius: radius.row,
  },
  inside: { paddingHorizontal: spacing.xs, paddingBottom: spacing.xs },
}));
