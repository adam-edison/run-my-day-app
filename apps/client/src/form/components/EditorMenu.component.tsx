import EllipsisVertical from 'lucide-react-native/icons/ellipsis-vertical';

import { Menu } from '../../layout/components/Menu.component';
import { MenuIcon } from '../../layout/components/MenuIcon.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import type { EditorMenuProps } from '../editor.domain';
import { IconButton } from './IconButton.component';

export function EditorMenu({ items }: EditorMenuProps) {
  const menu = useMenuAnchor();

  return (
    <>
      <IconButton
        label="More"
        icon={EllipsisVertical}
        isInBar
        menuState={menu.isOpen ? 'open' : 'closed'}
        onPress={menu.open}
      />
      <Menu
        label="More"
        isOpen={menu.isOpen}
        anchor={menu.anchor}
        footer={null}
        onClose={menu.close}
      >
        {items.map(({ label, icon, isDisabled, onPress }) => (
          <MenuItem
            key={label}
            label={label}
            leading={<MenuIcon icon={icon} />}
            isDisabled={isDisabled}
            onPress={() => {
              menu.close();
              onPress();
            }}
          />
        ))}
      </Menu>
    </>
  );
}
