import EllipsisVertical from 'lucide-react-native/icons/ellipsis-vertical';

import { IconButton } from '../../form/components/IconButton.component';
import { useMenuAnchor } from '../hooks/use-menu-anchor.hook';
import type { RowMenuProps } from '../row-menu.domain';
import { Menu } from './Menu.component';
import { MenuIcon } from './MenuIcon.component';
import { MenuItem } from './MenuItem.component';

export function RowMenu({ name, actions, isInBar, buttonRef }: RowMenuProps) {
  const menu = useMenuAnchor();
  const label = `More for ${name}`;

  return (
    <>
      <IconButton
        ref={buttonRef}
        label={label}
        icon={EllipsisVertical}
        isInBar={isInBar}
        menuState={menu.isOpen ? 'open' : 'closed'}
        onPress={menu.open}
      />
      <Menu
        label={label}
        footer={null}
        anchor={menu.anchor}
        isOpen={menu.isOpen}
        onClose={menu.close}
      >
        {actions.map(action => (
          <MenuItem
            key={action.label}
            label={action.label}
            leading={action.icon && <MenuIcon icon={action.icon} />}
            onPress={() => {
              menu.close();
              action.onPress();
            }}
          />
        ))}
      </Menu>
    </>
  );
}
