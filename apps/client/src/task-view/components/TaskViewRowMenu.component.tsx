import EllipsisVertical from 'lucide-react-native/icons/ellipsis-vertical';
import { type ComponentRef, useEffect, useRef } from 'react';
import type { View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { Menu } from '../../layout/components/Menu.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import type { TaskViewRowMenuProps } from '../task-view.domain';

export function TaskViewRowMenu({
  name,
  isFocusReturned,
  onRename,
  onDelete,
  onFocusReturned,
}: TaskViewRowMenuProps) {
  const menu = useMenuAnchor();
  const buttonRef = useRef<ComponentRef<typeof View>>(null);

  useEffect(() => {
    if (isFocusReturned) {
      buttonRef.current?.focus();
      onFocusReturned();
    }
  }, [isFocusReturned, onFocusReturned]);
  const label = `More for ${name}`;
  const actions = [
    { label: 'Rename', onPress: onRename },
    { label: 'Delete', onPress: onDelete },
  ];

  return (
    <>
      <IconButton
        ref={buttonRef}
        label={label}
        icon={EllipsisVertical}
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
