import { isLockedStatus, taskStatusLabels, toShareDone } from '@run-my-day/core/task';
import { StyleSheet, View } from 'react-native';

import { RowDragHandle } from '../../form/components/RowDragHandle.component';
import { HighlightOutline } from '../../navigation/components/HighlightOutline.component';
import { RowLink } from '../../navigation/components/RowLink.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, rowMinHeight } from '../../theme/theme.domain';
import type { TaskListRowProps } from '../task-list.domain';
import { toTaskRowLabel } from '../task.messages';
import { TaskRowSide } from './TaskRowSide.component';
import { TaskStatusIcon } from './TaskStatusIcon.component';

export function TaskListRow({
  task,
  timeText,
  isStriped,
  isHighlighted,
  onMove,
  onHold,
}: TaskListRowProps) {
  const styles = useStyles();
  const { id, title, status, steps, skipText } = task;
  const { dueText, dueStatus } = skipText === null ? task : { dueText: skipText, dueStatus: null };
  const isLocked = isLockedStatus(status);
  const shade = [isStriped && styles.stripedRow, isHighlighted && styles.highlightedRow];
  const rowStyle = StyleSheet.flatten([styles.row, shade, onMove !== null && styles.movableRow]);

  return (
    <View role="listitem" style={styles.item}>
      {onMove !== null && (
        <View style={[styles.handle, shade]}>
          <RowDragHandle
            name={title}
            height={rowMinHeight}
            isDraggable
            isSortable={false}
            onMove={onMove}
          />
        </View>
      )}
      <RowLink
        pathname="/tasks/[id]"
        id={id}
        label={toTaskRowLabel({ title, dueText, dueStatus }, timeText)}
        isDisabled={false}
        onHold={onHold}
        style={rowStyle}
      >
        <View role="img" aria-label={taskStatusLabels[status]} style={styles.status}>
          <TaskStatusIcon status={status} size={21} shareDone={toShareDone(steps)} />
        </View>
        <ThemedText numberOfLines={2} style={[styles.title, isLocked && styles.lockedTitle]}>
          {title}
        </ThemedText>
        <TaskRowSide dueText={dueText} dueStatus={dueStatus} status={status} timeText={timeText} />
      </RowLink>
      {isHighlighted && <HighlightOutline />}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  item: { flexDirection: 'row' },
  handle: {
    height: rowMinHeight,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  row: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    height: rowMinHeight,
    paddingLeft: 4,
    paddingRight: 15,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  movableRow: { paddingLeft: 0 },
  stripedRow: { backgroundColor: colors.stripe },
  highlightedRow: { backgroundColor: colors.now },
  status: { alignItems: 'center', justifyContent: 'center', width: 44, height: 48 },
  title: {
    flex: 1,
    minWidth: 0,
    fontFamily: fontFamily.semibold,
    lineHeight: 20,
  },
  lockedTitle: { color: colors.mutedForeground },
}));
