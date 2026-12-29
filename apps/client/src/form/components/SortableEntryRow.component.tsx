import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { dragHandleWidth, type SortableEntryRowProps } from '../row-controls.domain';
import { RowDragHandle } from './RowDragHandle.component';
import { RowSelectToggle } from './RowSelectToggle.component';

export function SortableEntryRow({
  name,
  index,
  height,
  canEdit,
  isHandleShown = true,
  isSelected,
  isCurrent,
  onMove,
  onToggle,
  children,
}: SortableEntryRowProps) {
  const styles = useStyles();
  const isStriped = index % 2 === 1;
  const handle = isHandleShown ? (
    <RowDragHandle
      name={name}
      height={height}
      isDraggable={canEdit}
      onMove={offset => onMove(index + offset)}
    />
  ) : (
    <View style={styles.noHandle} />
  );

  return (
    <View
      role="listitem"
      aria-label={name}
      aria-current={isCurrent}
      style={[
        styles.row,
        { minHeight: height },
        isStriped && styles.stripedRow,
        isCurrent && styles.currentRow,
      ]}
    >
      {onToggle === null ? (
        handle
      ) : (
        <RowSelectToggle name={name} isSelected={isSelected} height={height} onToggle={onToggle} />
      )}
      {children}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 2,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  stripedRow: { backgroundColor: colors.stripe },
  currentRow: { backgroundColor: colors.now },
  noHandle: { width: dragHandleWidth },
}));
