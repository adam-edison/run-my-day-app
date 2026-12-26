import Layers from 'lucide-react-native/icons/layers';
import Timer from 'lucide-react-native/icons/timer';

import { AddRow } from '../../layout/components/AddRow.component';
import { Menu } from '../../layout/components/Menu.component';
import { MenuIcon } from '../../layout/components/MenuIcon.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import type { AddStepRowProps } from '../step.domain';

export function AddStepRow({ onAddStep, onAddGroup }: AddStepRowProps) {
  const menu = useMenuAnchor();
  const choices = [
    { label: 'Step', icon: Timer, onPress: onAddStep },
    { label: 'Step group', icon: Layers, onPress: onAddGroup },
  ];

  return (
    <>
      <AddRow label="Add a step" opens="menu" isOpen={menu.isOpen} onPress={menu.open} />
      <Menu
        label="Add"
        isOpen={menu.isOpen}
        anchor={menu.anchor}
        footer={null}
        onClose={menu.close}
      >
        {choices.map(({ label, icon, onPress }) => (
          <MenuItem
            key={label}
            label={label}
            leading={<MenuIcon icon={icon} />}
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
