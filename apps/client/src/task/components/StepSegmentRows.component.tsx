import type { StepDraft } from '@run-my-day/core/task-editor';
import Sortable from 'react-native-sortables';

import { spacing } from '../../theme/theme.domain';
import type { StepSegmentRowsProps } from '../step.domain';
import { StepRow } from './StepRow.component';

export function StepSegmentRows({ segment, stepCount, list }: StepSegmentRowsProps) {
  const { canEditSteps, canMarkDone, isSelecting, selectedKeys, rowProps, stepActions } = list;

  return (
    <Sortable.Grid
      columns={1}
      rowGap={spacing.sm}
      data={segment.steps}
      keyExtractor={(step: StepDraft) => step.key}
      customHandle
      dragActivationDelay={0}
      sortEnabled={canEditSteps}
      renderItem={({ item, index }) => (
        <StepRow
          step={item}
          index={segment.start + index}
          stepCount={stepCount}
          canEdit={canEditSteps}
          canMarkDone={canMarkDone}
          {...rowProps}
          isSelected={selectedKeys.includes(item.key)}
          onToggleSelected={isSelecting ? stepActions.toggleStep : null}
        />
      )}
      onDragStart={stepActions.startDrag}
      onDragEnd={({ key, toIndex }) => stepActions.endDrag(key, segment.start + toIndex)}
    />
  );
}
