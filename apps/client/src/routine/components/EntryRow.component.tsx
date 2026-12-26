import { View } from 'react-native';

import { RowDragHandle } from '../../form/components/RowDragHandle.component';
import { RowSelectToggle } from '../../form/components/RowSelectToggle.component';
import { TaskRow } from '../../task/components/TaskRow.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { EntryRowProps } from '../routine.domain';
import { IncludedRoutineRow } from './IncludedRoutineRow.component';

const LEAD_HEIGHT = 44;

export function EntryRow({
  item,
  index,
  canEdit,
  isSelected,
  onMoveEntry,
  onToggleSelected,
}: EntryRowProps) {
  const styles = useStyles();
  const { entry } = item;
  const name = 'task' in item ? item.task.title : item.routine.name;
  const isStriped = index % 2 === 1;
  const leading = (
    <View style={styles.lead}>
      {onToggleSelected === null ? (
        <RowDragHandle
          name={name}
          height={LEAD_HEIGHT}
          isDraggable={canEdit}
          onMove={offset => onMoveEntry(entry.key, index + offset)}
        />
      ) : (
        <RowSelectToggle
          name={name}
          isSelected={isSelected}
          height={LEAD_HEIGHT}
          onToggle={() => onToggleSelected(entry.key)}
        />
      )}
    </View>
  );

  return (
    <View role="listitem" aria-label={name} style={[styles.row, isStriped && styles.stripedRow]}>
      {'task' in item ? (
        <TaskRow task={item.task} leading={leading} isLinkDisabled={onToggleSelected !== null} />
      ) : (
        <IncludedRoutineRow
          routine={item.routine}
          leading={leading}
          isLinkDisabled={onToggleSelected !== null}
        />
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: { borderBottomWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  stripedRow: { backgroundColor: colors.stripe },
  lead: { justifyContent: 'center', paddingHorizontal: spacing.xs },
}));
