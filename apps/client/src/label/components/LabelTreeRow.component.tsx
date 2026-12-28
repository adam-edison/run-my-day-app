import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { RowDragHandle } from '../../form/components/RowDragHandle.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { useLabelSettleStyle } from '../hooks/use-label-settle-style.hook';
import { labelRowHeights, type LabelTreeRowProps } from '../label-row.domain';
import { LabelFoldButton } from './LabelFoldButton.component';
import { LabelRowMenu } from './LabelRowMenu.component';
import { LabelRowName } from './LabelRowName.component';
import { LevelGuides } from './LevelGuides.component';

export function LabelTreeRow({
  row,
  index,
  look,
  level,
  isHeld,
  isDropTarget,
  isDraggable,
  settle,
  count,
  isChosen,
  onChoose,
  onToggleFold,
  onMoveByKeys,
  onEdit,
  onDelete,
}: LabelTreeRowProps) {
  const styles = useStyles();
  const { label } = row;
  const settleStyle = useLabelSettleStyle(label.id, settle);
  const isStriped = look === 'page' && index % 2 === 1;

  return (
    <Animated.View
      role="listitem"
      aria-label={label.name}
      aria-level={level}
      style={[
        styles.row,
        { height: labelRowHeights[look] },
        look === 'page' && styles.pageRow,
        (isStriped || isChosen) && styles.stripedRow,
        isHeld && styles.heldRow,
        settleStyle,
      ]}
    >
      <LevelGuides level={level} />
      <View style={styles.handle}>
        <RowDragHandle
          name={label.name}
          height={labelRowHeights[look]}
          isDraggable={isDraggable}
          onMove={rows => onMoveByKeys(label.id, { rows, levels: 0 })}
          onIndent={
            label.kind === 'tag' ? levels => onMoveByKeys(label.id, { rows: 0, levels }) : undefined
          }
        />
      </View>
      <LabelFoldButton row={row} onToggle={onToggleFold} />
      <LabelRowName
        label={label}
        look={look}
        count={count}
        isChosen={isChosen}
        onChoose={onChoose}
      />
      <LabelRowMenu label={label} onEdit={onEdit} onDelete={onDelete} />
      {isDropTarget && <View testID="drop-target" style={styles.dropTarget} />}
    </Animated.View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
  },
  handle: { marginRight: -3 },
  pageRow: { borderBottomWidth: 1, borderColor: colors.border },
  stripedRow: { backgroundColor: colors.stripe },
  heldRow: { backgroundColor: colors.now, boxShadow: colors.raisedShadow },
  dropTarget: {
    position: 'absolute',
    inset: 0,
    borderWidth: 2,
    borderColor: colors.primary,
    pointerEvents: 'none',
  },
}));
