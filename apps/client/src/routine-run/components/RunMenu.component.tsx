import Timer from 'lucide-react-native/icons/timer';
import { useState } from 'react';

import { MoreMenu } from '../../form/components/MoreMenu.component';
import { MenuIcon } from '../../layout/components/MenuIcon.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import type { RunMenuProps } from '../routine-run.domain';
import { PauseLengthDialog } from './PauseLengthDialog.component';

export function RunMenu({ onPauseFor }: RunMenuProps) {
  const [isPauseOpen, setIsPauseOpen] = useState(false);

  return (
    <>
      <MoreMenu>
        {close => (
          <MenuItem
            label="Pause for a set time"
            leading={<MenuIcon icon={Timer} />}
            onPress={() => {
              close();
              setIsPauseOpen(true);
            }}
          />
        )}
      </MoreMenu>
      {isPauseOpen && (
        <PauseLengthDialog
          onChoose={lengthSeconds => {
            setIsPauseOpen(false);
            onPauseFor(lengthSeconds);
          }}
          onClose={() => setIsPauseOpen(false)}
        />
      )}
    </>
  );
}
