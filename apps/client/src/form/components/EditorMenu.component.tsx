import { MenuIcon } from '../../layout/components/MenuIcon.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import type { EditorMenuProps } from '../editor.domain';
import { MoreMenu } from './MoreMenu.component';

export function EditorMenu({ items }: EditorMenuProps) {
  return (
    <MoreMenu>
      {close =>
        items.map(({ label, icon, isDisabled, onPress }) => (
          <MenuItem
            key={label}
            label={label}
            leading={<MenuIcon icon={icon} />}
            isDisabled={isDisabled}
            onPress={() => {
              close();
              onPress();
            }}
          />
        ))
      }
    </MoreMenu>
  );
}
