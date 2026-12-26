import { View } from 'react-native';

import { RowDragHandle } from '../../form/components/RowDragHandle.component';
import { RowSelectToggle } from '../../form/components/RowSelectToggle.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, rowMinHeight } from '../../theme/theme.domain';
import type { EntryRowProps } from '../routine.domain';
import { toEntryName } from '../routine.messages';
import { EntryRowLink } from './EntryRowLink.component';

export function EntryRow({
  item,
  index,
  canEdit,
  isSelected,
  onMoveEntry,
  onToggleSelected,
}: EntryRowProps) {
  const styles = useStyles();
  const { key } = item.entry;
  const name = toEntryName(item);
  const isStriped = index % 2 === 1;
  const onToggle = onToggleSelected === null ? null : () => onToggleSelected(key);

  return (
    <View role="listitem" aria-label={name} style={[styles.row, isStriped && styles.stripedRow]}>
      {onToggle === null ? (
        <RowDragHandle
          name={name}
          height={rowMinHeight}
          isDraggable={canEdit}
          onMove={offset => onMoveEntry(key, index + offset)}
        />
      ) : (
        <RowSelectToggle
          name={name}
          isSelected={isSelected}
          height={rowMinHeight}
          onToggle={onToggle}
        />
      )}
      <ThemedText variant="muted" style={styles.number}>
        {index + 1}
      </ThemedText>
      <EntryRowLink item={item} onToggle={onToggle} />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: rowMinHeight,
    paddingLeft: 2,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  stripedRow: { backgroundColor: colors.stripe },
  number: {
    minWidth: 18,
    marginRight: 6,
    fontSize: fontSize.caption,
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
  },
}));
