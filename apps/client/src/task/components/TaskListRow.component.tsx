import { isLockedStatus, taskStatusLabels, toShareDone } from '@run-my-day/core/task';
import { StyleSheet, View } from 'react-native';

import { RowDragHandle } from '../../form/components/RowDragHandle.component';
import { RowLink } from '../../navigation/components/RowLink.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, rowMinHeight } from '../../theme/theme.domain';
import type { TaskListRowProps } from '../task.domain';
import { toTaskRowLabel } from '../task.messages';
import { OverduePill } from './OverduePill.component';
import { TaskStatusIcon } from './TaskStatusIcon.component';

export function TaskListRow({ task, timeText, isStriped, onMove, onHold }: TaskListRowProps) {
  const styles = useStyles();
  const { id, title, status, steps, dueText, dueStatus } = task;
  const isLocked = isLockedStatus(status);
  const sideText = timeText ?? dueText;
  const stripe = isStriped && styles.stripedRow;
  const rowStyle = StyleSheet.flatten([styles.row, stripe, onMove !== null && styles.movableRow]);

  return (
    <View role="listitem" style={styles.item}>
      {onMove !== null && (
        <View style={[styles.handle, stripe]}>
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
        label={toTaskRowLabel(task, timeText)}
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
        {sideText !== null && (
          <View style={styles.due}>
            {dueStatus === 'overdue' && timeText === null ? (
              <OverduePill text={sideText} />
            ) : (
              <ThemedText
                variant="muted"
                numberOfLines={1}
                style={[styles.dueText, status === 'done' && styles.doneDueText]}
              >
                {sideText}
              </ThemedText>
            )}
          </View>
        )}
      </RowLink>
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
  status: { alignItems: 'center', justifyContent: 'center', width: 44, height: 48 },
  title: {
    flex: 1,
    minWidth: 0,
    fontFamily: fontFamily.semibold,
    lineHeight: 20,
  },
  lockedTitle: { color: colors.mutedForeground },
  due: { flexShrink: 0, paddingLeft: 10 },
  dueText: { fontSize: 13.5, lineHeight: 18 },
  doneDueText: { textDecorationLine: 'line-through' },
}));
