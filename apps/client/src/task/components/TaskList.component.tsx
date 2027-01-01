import { dragHandleWidth } from '../../form/row-controls.domain';
import { DraggablePageList } from '../../navigation/components/DraggablePageList.component';
import { PageList } from '../../navigation/components/PageList.component';
import { rowMinHeight } from '../../theme/theme.domain';
import type { TaskListEntry, TaskListProps } from '../task-list.domain';
import {
  AFTER_LIMIT_TITLE,
  NOT_DUE_TITLE,
  toLimitUseText,
  toTaskTimeText,
  WITHIN_LIMIT_TITLE,
} from '../limit-parts.messages';
import { listTaskMoves, toEntryKey, toTaskListEntries } from '../task-list-entries.helpers';
import { LimitHeader } from './LimitHeader.component';
import { TaskListRow } from './TaskListRow.component';
import { TooLongHeader } from './TooLongHeader.component';
import { TooLongRow } from './TooLongRow.component';

export function TaskList({
  parts,
  limitUse,
  fittingLimit,
  onRaiseLimit,
  moveTask,
  highlightedId,
  onEndReached,
  onHoldTask,
  onSplitStep,
}: TaskListProps) {
  const { tooLong, within, after, notDue } = parts;
  const tasks = [...tooLong, ...within, ...after, ...notDue];
  const limit = limitUse?.limit ?? null;
  const entries = toTaskListEntries(parts, limit);
  const listProps = {
    label: 'Tasks',
    itemHeight: rowMinHeight,
    data: entries,
    revealedKey: highlightedId,
    onEndReached,
    keyExtractor: toEntryKey,
    renderItem(entry: TaskListEntry) {
      if (entry.type === 'tooLongStep') {
        return <TooLongRow step={entry.step} onSplit={() => onSplitStep(entry.step)} />;
      }

      if (entry.type === 'tooLong') {
        return fittingLimit === null ? null : (
          <TooLongHeader fittingLimit={fittingLimit} onRaiseLimit={onRaiseLimit} />
        );
      }

      if (entry.type === 'within') {
        const useText = limitUse === null ? null : toLimitUseText(limitUse);
        return <LimitHeader title={WITHIN_LIMIT_TITLE} text={useText} />;
      }

      if (entry.type === 'afterLimit') {
        return <LimitHeader title={AFTER_LIMIT_TITLE} text={null} />;
      }

      if (entry.type === 'notDue') {
        return <LimitHeader title={NOT_DUE_TITLE} text={null} />;
      }

      const { task, isStriped } = entry;
      return (
        <TaskListRow
          task={task}
          timeText={toTaskTimeText(task, limit)}
          isStriped={isStriped}
          isHighlighted={task.id === highlightedId}
          onHold={() => onHoldTask(task)}
          onMove={
            moveTask === null
              ? null
              : offset => {
                  const toIndex = tasks.indexOf(task) + offset;

                  if (toIndex >= 0 && toIndex < tasks.length) {
                    moveTask({ items: tasks, item: task, toIndex });
                  }
                }
          }
        />
      );
    },
  };

  if (moveTask === null) {
    return <PageList {...listProps} />;
  }

  return (
    <DraggablePageList
      {...listProps}
      drag={{
        handleWidth: dragHandleWidth,
        fixedIndexes: entries.flatMap((entry, index) => (entry.type === 'task' ? [] : [index])),
        onMove: move => listTaskMoves(move).forEach(moveTask),
      }}
    />
  );
}
