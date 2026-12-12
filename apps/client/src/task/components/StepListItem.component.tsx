import { View } from 'react-native';

import { spacing } from '../../theme/theme.domain';
import type { StepListItemProps } from '../task.domain';
import { GroupRow } from './GroupRow.component';
import { StepRow } from './StepRow.component';

const INDENT_PER_DEPTH = spacing.lg;

export function StepListItem({
  row,
  groupPosition,
  canEdit,
  isSelected,
  onSave,
  onRenameStep,
  onMoveStep,
  onDeleteStep,
  onRenameGroup,
  onUngroup,
  onMoveGroup,
  onOpenEstimate,
  onOpenLoopCount,
  onOpenTimeSpent,
  onToggleSelected,
  onPasteAfter,
}: StepListItemProps) {
  const indent = { marginLeft: row.depth * INDENT_PER_DEPTH };

  if (row.type === 'group') {
    return (
      <View style={indent}>
        <GroupRow
          group={row.group}
          position={groupPosition}
          estimateSeconds={row.estimateSeconds}
          canMoveUp={row.canMoveUp}
          canMoveDown={row.canMoveDown}
          canEdit={canEdit}
          onSave={onSave}
          onRenameGroup={onRenameGroup}
          onOpenLoopCount={key => onOpenLoopCount({ type: 'group', key })}
          onUngroup={onUngroup}
          onMoveGroup={onMoveGroup}
        />
      </View>
    );
  }

  return (
    <View style={indent}>
      <StepRow
        step={row.step}
        index={row.index}
        canMoveUp={row.canMoveUp}
        canMoveDown={row.canMoveDown}
        canEdit={canEdit}
        onRenameStep={onRenameStep}
        onSave={onSave}
        onOpenEstimate={onOpenEstimate}
        onOpenLoopCount={key => onOpenLoopCount({ type: 'step', key })}
        onOpenTimeSpent={onOpenTimeSpent}
        onMoveStep={onMoveStep}
        onDeleteStep={onDeleteStep}
        isSelected={isSelected}
        onToggleSelected={onToggleSelected}
        onPasteAfter={onPasteAfter}
      />
    </View>
  );
}
