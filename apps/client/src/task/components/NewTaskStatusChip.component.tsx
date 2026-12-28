import { emptyNewTaskDraft, newTaskStatusSchema, taskStatusLabels } from '@run-my-day/core/task';

import { Menu } from '../../layout/components/Menu.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import type { NewTaskStatusChipProps } from '../quick-add.domain';
import { QuickAddChip } from './QuickAddChip.component';
import { TaskStatusIcon } from './TaskStatusIcon.component';

export function NewTaskStatusChip({ status, canChoose, onChangeStatus }: NewTaskStatusChipProps) {
  const menu = useMenuAnchor();

  return (
    <>
      <QuickAddChip
        label="Status"
        leading={<TaskStatusIcon status={status} size={17} />}
        isChosen={status !== emptyNewTaskDraft.status}
        text={taskStatusLabels[status]}
        isMenuOpen={menu.isOpen}
        canChoose={canChoose}
        onPress={menu.open}
      />
      <Menu
        label="Status"
        isOpen={menu.isOpen}
        anchor={menu.anchor}
        footer={null}
        onClose={menu.close}
      >
        {newTaskStatusSchema.options.map(option => (
          <MenuItem
            key={option}
            label={taskStatusLabels[option]}
            leading={<TaskStatusIcon status={option} />}
            isChosen={option === status}
            onPress={() => {
              menu.close();
              onChangeStatus(option);
            }}
          />
        ))}
      </Menu>
    </>
  );
}
