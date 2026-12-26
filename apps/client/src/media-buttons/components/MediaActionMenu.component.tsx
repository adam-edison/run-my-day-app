import { type MediaAction, mediaActionChoices } from '@run-my-day/core/media-buttons';
import Check from 'lucide-react-native/icons/check';
import Lightbulb from 'lucide-react-native/icons/lightbulb';
import Pause from 'lucide-react-native/icons/pause';
import Plus from 'lucide-react-native/icons/plus';
import SkipForward from 'lucide-react-native/icons/skip-forward';
import Square from 'lucide-react-native/icons/square';
import Timer from 'lucide-react-native/icons/timer';
import X from 'lucide-react-native/icons/x';
import type { ComponentType } from 'react';

import type { IconProps } from '../../form/form.domain';
import { Menu } from '../../layout/components/Menu.component';
import { MenuIcon } from '../../layout/components/MenuIcon.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import type { MediaActionMenuProps } from '../media-buttons.domain';

const actionIcons: Record<MediaAction['type'], ComponentType<IconProps>> = {
  markStepDone: Check,
  pauseOrResume: Pause,
  pauseForSetTime: Timer,
  addTime: Plus,
  skipStep: SkipForward,
  skipTask: SkipForward,
  stopRun: Square,
  toggleScreenOn: Lightbulb,
  doNothing: X,
};

export function MediaActionMenu({ label, chosen, menu, onChoose }: MediaActionMenuProps) {
  return (
    <Menu
      label={label}
      isOpen={menu.isOpen}
      anchor={menu.anchor}
      footer={null}
      onClose={menu.close}
    >
      {mediaActionChoices.map(choice => (
        <MenuItem
          key={choice.type}
          label={choice.label}
          leading={<MenuIcon icon={actionIcons[choice.type]} />}
          isChosen={choice.type === chosen}
          isOption
          onPress={() => {
            menu.close();
            onChoose(choice.type);
          }}
        />
      ))}
    </Menu>
  );
}
