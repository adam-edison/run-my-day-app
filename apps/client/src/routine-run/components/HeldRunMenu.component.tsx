import SkipForward from 'lucide-react-native/icons/skip-forward';

import { MoreMenu } from '../../form/components/MoreMenu.component';
import { MenuIcon } from '../../layout/components/MenuIcon.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import type { HeldRunMenuProps } from '../routine-run.domain';

export function HeldRunMenu({ onSkipStep, onSkipTask }: HeldRunMenuProps) {
  return (
    <MoreMenu>
      {close => (
        <>
          <MenuItem
            label="Skip the step"
            leading={<MenuIcon icon={SkipForward} />}
            onPress={() => {
              close();
              onSkipStep();
            }}
          />
          <MenuItem
            label="Skip the whole task"
            leading={<MenuIcon icon={SkipForward} />}
            onPress={() => {
              close();
              onSkipTask();
            }}
          />
        </>
      )}
    </MoreMenu>
  );
}
