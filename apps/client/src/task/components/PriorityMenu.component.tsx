import { Menu } from '../../layout/components/Menu.component';
import { MenuField } from '../../layout/components/MenuField.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import { PRIORITY_MENU_ORDER, type PriorityMenuProps } from '../priority.domain';
import { PRIORITY_MENU_LABELS } from '../task.messages';
import { PriorityFlag } from './PriorityFlag.component';

export function PriorityMenu({ priority, canEdit, onChangePriority }: PriorityMenuProps) {
  const menu = useMenuAnchor();

  return (
    <MenuField
      label="Priority"
      valueLabel={PRIORITY_MENU_LABELS[priority]}
      leading={<PriorityFlag priority={priority} />}
      canChoose={canEdit}
      isOpen={menu.isOpen}
      onOpen={menu.open}
    >
      <Menu
        label="Priority"
        isOpen={menu.isOpen}
        anchor={menu.anchor}
        footer={null}
        onClose={menu.close}
      >
        {PRIORITY_MENU_ORDER.map(option => (
          <MenuItem
            key={option}
            label={PRIORITY_MENU_LABELS[option]}
            leading={<PriorityFlag priority={option} />}
            isChosen={option === priority}
            onPress={() => {
              menu.close();

              if (option !== priority) {
                onChangePriority(option);
              }
            }}
          />
        ))}
      </Menu>
    </MenuField>
  );
}
