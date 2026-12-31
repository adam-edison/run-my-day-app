import { dragHandleWidth } from '../../form/row-controls.domain';
import { DraggablePageList } from '../../navigation/components/DraggablePageList.component';
import { PageList } from '../../navigation/components/PageList.component';
import { rowMinHeight } from '../../theme/theme.domain';
import type { TaskListEntry, TaskListProps } from '../task.domain';
import {
  AFTER_LIMIT_TITLE,
  OTHER_DAYS_TITLE,
  toLimitEndText,
  toLimitUseText,
  toTaskTimeText,
  WITHIN_LIMIT_TITLE,
} from '../limit-parts.messages';
import { listTaskMoves, toEntryKey, toTaskListEntries } from '../task-list-entries.helpers';
import { toTooLongHeight } from '../too-long-steps.helpers';
import { LimitHeader } from './LimitHeader.component';
import { TaskListRow } from './TaskListRow.component';
import { TooLongSteps } from './TooLongSteps.component';

export function TaskList({
  parts,
  limitUse,
  tooLongProps,
  moveTask,
  onEndReached,
  onHoldTask,
}: TaskListProps) {
  const { within, after, otherDays } = parts;
  const tasks = [...within, ...after, ...otherDays];
  const entries = toTaskListEntries(parts);
  const isWithinShown = limitUse !== null && within.length > 0;
  const limit = limitUse?.limit ?? null;
  const listProps = {
    label: 'Tasks',
    itemHeight: rowMinHeight,
    data: entries,
    header: (
      <>
        <TooLongSteps {...tooLongProps} />
        {isWithinShown && (
          <LimitHeader title={WITHIN_LIMIT_TITLE} text={toLimitUseText(limitUse)} />
        )}
      </>
    ),
    headerHeight: toTooLongHeight(tooLongProps) + (isWithinShown ? rowMinHeight : 0),
    onEndReached,
    keyExtractor: toEntryKey,
    renderItem(entry: TaskListEntry) {
      if (entry.type === 'afterLimit') {
        const text = limitUse === null ? null : toLimitEndText(limitUse);
        return <LimitHeader title={AFTER_LIMIT_TITLE} text={text} />;
      }

      if (entry.type === 'otherDays') {
        return <LimitHeader title={OTHER_DAYS_TITLE} text={null} />;
      }

      const { task, isStriped } = entry;
      return (
        <TaskListRow
          task={task}
          timeText={toTaskTimeText(task, limit)}
          isStriped={isStriped}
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
