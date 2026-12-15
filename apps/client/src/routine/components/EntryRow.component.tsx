import { toTaskSummaryText } from '@run-my-day/core/routine';
import { Text, View } from 'react-native';

import { MoveButtons } from '../../form/components/MoveButtons.component';
import { RowDragHandle } from '../../form/components/RowDragHandle.component';
import { RowSelectToggle } from '../../form/components/RowSelectToggle.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, rowMinHeight, spacing } from '../../theme/theme.domain';
import type { EntryRowProps } from '../routine.domain';

const TITLE_LINE_HEIGHT = 22;

export function EntryRow({
  entry,
  index,
  entryCount,
  canEdit,
  isSelected,
  onMoveEntry,
  onToggleSelected,
}: EntryRowProps) {
  const styles = useStyles();
  const { title, steps } = entry.task;
  const position = index + 1;

  return (
    <View role="listitem" aria-label={title} style={styles.row}>
      <View style={styles.mainLine}>
        {onToggleSelected === null ? (
          <RowDragHandle name={title} height={TITLE_LINE_HEIGHT} isDraggable={canEdit} />
        ) : (
          <RowSelectToggle
            name={title}
            isSelected={isSelected}
            height={TITLE_LINE_HEIGHT}
            onToggle={() => onToggleSelected(entry.key)}
          />
        )}
        <Text aria-hidden style={styles.number}>
          {position}
        </Text>
        <View style={styles.details}>
          <Text style={styles.title}>{title}</Text>
          <ThemedText variant="muted" style={styles.summary}>
            {toTaskSummaryText(steps)}
          </ThemedText>
        </View>
      </View>
      <MoveButtons
        name={title}
        index={index}
        count={entryCount}
        canMove={canEdit && onToggleSelected === null}
        onMove={toIndex => onMoveEntry(entry.key, toIndex)}
      />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    gap: spacing.xs,
    minHeight: rowMinHeight,
    padding: spacing.sm,
    backgroundColor: colors.popover,
    borderColor: colors.border,
    borderRadius: radius.row,
    borderWidth: 1,
  },
  mainLine: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs },
  number: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.body,
    lineHeight: TITLE_LINE_HEIGHT,
  },
  details: { flex: 1, minWidth: 0 },
  title: {
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    lineHeight: TITLE_LINE_HEIGHT,
  },
  summary: { fontSize: fontSize.caption },
}));
