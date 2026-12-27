import { SortableEntryRow } from '../../form/components/SortableEntryRow.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, rowMinHeight } from '../../theme/theme.domain';
import type { EntryRowProps } from '../routine.domain';
import { toEntryName } from '../routine.messages';
import { EntryRowLink } from './EntryRowLink.component';

export function EntryRow({
  entry,
  index,
  canEdit,
  isSelected,
  onMoveEntry,
  onToggleSelected,
}: EntryRowProps) {
  const styles = useStyles();
  const { key } = entry;
  const onToggle = onToggleSelected === null ? null : () => onToggleSelected(key);

  return (
    <SortableEntryRow
      name={toEntryName(entry)}
      index={index}
      height={rowMinHeight}
      canEdit={canEdit}
      isSelected={isSelected}
      onMove={toIndex => onMoveEntry(key, toIndex)}
      onToggle={onToggle}
    >
      <ThemedText variant="muted" style={styles.number}>
        {index + 1}
      </ThemedText>
      <EntryRowLink entry={entry} onToggle={onToggle} />
    </SortableEntryRow>
  );
}

const useStyles = themedStyles(() => ({
  number: {
    minWidth: 18,
    marginRight: 6,
    fontSize: fontSize.caption,
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
  },
}));
