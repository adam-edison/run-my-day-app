import Layers from 'lucide-react-native/icons/layers';
import Timer from 'lucide-react-native/icons/timer';

import { useChoiceAfterClose } from '../../form/hooks/use-choice-after-close.hook';
import { AddRow } from '../../layout/components/AddRow.component';
import { Menu } from '../../layout/components/Menu.component';
import { MenuIcon } from '../../layout/components/MenuIcon.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import type { AddStepRowProps } from '../step.domain';

const addChoices = [
  { value: 'step', label: 'Step', icon: Timer },
  { value: 'group', label: 'Step group', icon: Layers },
];

export function AddStepRow({ onAddStep, onAddGroup }: AddStepRowProps) {
  const menu = useMenuAnchor();
  const choice = useChoiceAfterClose(value => {
    const add = value === 'group' ? onAddGroup : onAddStep;
    add();
  }, true);

  return (
    <>
      <AddRow label="Add a step" opens="menu" isOpen={menu.isOpen} onPress={menu.open} />
      <Menu
        label="Add"
        isOpen={menu.isOpen}
        anchor={menu.anchor}
        footer={null}
        onDismiss={choice.applyChoice}
        onClose={menu.close}
      >
        {addChoices.map(({ value, label, icon }) => (
          <MenuItem
            key={value}
            label={label}
            leading={<MenuIcon icon={icon} />}
            onPress={() => {
              menu.close();
              choice.choose(value);
            }}
          />
        ))}
      </Menu>
    </>
  );
}
