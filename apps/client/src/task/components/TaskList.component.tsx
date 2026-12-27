import { dragHandleWidth } from '../../form/row-controls.domain';
import { DraggablePageList } from '../../navigation/components/DraggablePageList.component';
import { PageList } from '../../navigation/components/PageList.component';
import { rowMinHeight } from '../../theme/theme.domain';
import type { TaskListProps } from '../task.domain';
import { TaskListRow } from './TaskListRow.component';

export function TaskList({ tasks, moveTask, onEndReached, onHoldTask }: TaskListProps) {
  if (moveTask === null) {
    return (
      <PageList
        label="Tasks"
        itemHeight={rowMinHeight}
        data={tasks}
        onEndReached={onEndReached}
        keyExtractor={task => task.id}
        renderItem={(task, index) => (
          <TaskListRow
            task={task}
            isStriped={index % 2 === 1}
            onMove={null}
            onHold={() => onHoldTask(task)}
          />
        )}
      />
    );
  }

  return (
    <DraggablePageList
      label="Tasks"
      itemHeight={rowMinHeight}
      data={tasks}
      onEndReached={onEndReached}
      drag={{ handleWidth: dragHandleWidth, onMove: moveTask }}
      keyExtractor={task => task.id}
      renderItem={(task, index) => (
        <TaskListRow
          task={task}
          isStriped={index % 2 === 1}
          onHold={() => onHoldTask(task)}
          onMove={offset => {
            const toIndex = index + offset;

            if (toIndex >= 0 && toIndex < tasks.length) {
              moveTask({ items: tasks, item: task, toIndex });
            }
          }}
        />
      )}
    />
  );
}
