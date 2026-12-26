import EllipsisVertical from 'lucide-react-native/icons/ellipsis-vertical';

import { Menu } from '../../layout/components/Menu.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import type { MoreMenuProps } from '../form.domain';
import { IconButton } from './IconButton.component';

export function MoreMenu({ buttonRef, renderItems }: MoreMenuProps) {
  const menu = useMenuAnchor();

  return (
    <>
      <IconButton
        ref={buttonRef}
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
        {renderItems(menu.close)}
      </Menu>
    </>
  );
}
