import { Menu } from '../../layout/components/Menu.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { PRIORITY_MENU_ORDER, type PriorityChoiceMenuProps } from '../priority.domain';
import { PRIORITY_MENU_LABELS } from '../task.messages';
import { PriorityFlag } from './PriorityFlag.component';

export function PriorityChoiceMenu({
  priority,
  isOpen,
  anchor,
  onClose,
  onChangePriority,
}: PriorityChoiceMenuProps) {
  return (
    <Menu label="Priority" isOpen={isOpen} anchor={anchor} footer={null} onClose={onClose}>
      {PRIORITY_MENU_ORDER.map(option => (
        <MenuItem
          key={option}
          label={PRIORITY_MENU_LABELS[option]}
          leading={<PriorityFlag priority={option} />}
          isOption
          isChosen={option === priority}
          onPress={() => {
            onClose();

            if (option !== priority) {
              onChangePriority(option);
            }
          }}
        />
      ))}
    </Menu>
  );
}
