import EllipsisVertical from 'lucide-react-native/icons/ellipsis-vertical';

import { IconButton } from '../../form/components/IconButton.component';
import { Menu } from '../../layout/components/Menu.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import type { LabelRowMenuProps } from '../label-row.domain';

export function LabelRowMenu({ label, onEdit, onDelete }: LabelRowMenuProps) {
  const menu = useMenuAnchor();
  const menuLabel = `More for ${label.name}`;
  const actions = [
    { label: 'Edit', onPress: onEdit },
    { label: 'Delete', onPress: onDelete },
  ];

  return (
    <>
      <IconButton
        label={menuLabel}
        icon={EllipsisVertical}
        isInBar
        menuState={menu.isOpen ? 'open' : 'closed'}
        onPress={menu.open}
      />
      <Menu
        label={menuLabel}
        footer={null}
        anchor={menu.anchor}
        isOpen={menu.isOpen}
        onClose={menu.close}
      >
        {actions.map(action => (
          <MenuItem
            key={action.label}
            label={action.label}
            onPress={() => {
              menu.close();
              action.onPress(label);
            }}
          />
        ))}
      </Menu>
    </>
  );
}
