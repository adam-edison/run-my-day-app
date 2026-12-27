import { taskStatusLabels, taskStatusSchema } from '@run-my-day/core/task';
import { useState } from 'react';

import { Menu } from '../../layout/components/Menu.component';
import { MenuField } from '../../layout/components/MenuField.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import type { StatusMenuProps } from '../task.domain';
import { CancelRepeatingTaskConfirmation } from './CancelRepeatingTaskConfirmation.component';
import { CompleteTaskConfirmation } from './CompleteTaskConfirmation.component';
import { TaskStatusIcon } from './TaskStatusIcon.component';

export function StatusMenu({
  status,
  isRepeating,
  canEdit,
  canComplete,
  isSlidingIn,
  onChangeStatus,
  onCompleteTask,
}: StatusMenuProps) {
  const menu = useMenuAnchor();
  const label = taskStatusLabels[status];
  const [isConfirmingComplete, setIsConfirmingComplete] = useState(false);
  const [isConfirmingCancel, setIsConfirmingCancel] = useState(false);

  return (
    <MenuField
      label="Status"
      valueLabel={label}
      leading={<TaskStatusIcon status={status} />}
      canChoose={canEdit}
      isSlidingIn={isSlidingIn}
      isOpen={menu.isOpen}
      onOpen={menu.open}
    >
      <Menu
        label="Status"
        isOpen={menu.isOpen}
        anchor={menu.anchor}
        footer={null}
        onClose={menu.close}
      >
        {taskStatusSchema.options.map(option => (
          <MenuItem
            key={option}
            label={taskStatusLabels[option]}
            leading={<TaskStatusIcon status={option} />}
            isOption
            isChosen={option === status}
            isDisabled={option === 'done' && !canComplete}
            onPress={() => {
              menu.close();

              if (option === status) {
                return;
              }

              if (option === 'done') {
                setIsConfirmingComplete(true);
              } else if (option === 'canceled' && isRepeating) {
                setIsConfirmingCancel(true);
              } else {
                onChangeStatus(option);
              }
            }}
          />
        ))}
      </Menu>
      <CompleteTaskConfirmation
        isOpen={isConfirmingComplete}
        onChoose={openSteps => {
          setIsConfirmingComplete(false);
          onCompleteTask(openSteps);
        }}
        onCancel={() => setIsConfirmingComplete(false)}
      />
      <CancelRepeatingTaskConfirmation
        isOpen={isConfirmingCancel}
        onConfirm={() => {
          setIsConfirmingCancel(false);
          onChangeStatus('canceled');
        }}
        onCancel={() => setIsConfirmingCancel(false)}
      />
    </MenuField>
  );
}
