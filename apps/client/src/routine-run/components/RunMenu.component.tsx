import Timer from 'lucide-react-native/icons/timer';
import { useState } from 'react';

import { MoreMenu } from '../../form/components/MoreMenu.component';
import { MenuIcon } from '../../layout/components/MenuIcon.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import type { RunMenuProps } from '../routine-run.domain';
import { RunLengthDialog } from './RunLengthDialog.component';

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
      <RunLengthDialog
        title="Pause for"
        chooseLabel="Pause"
        isOpen={isPauseOpen}
        onChoose={lengthSeconds => {
          setIsPauseOpen(false);
          onPauseFor(lengthSeconds);
        }}
        onClose={() => setIsPauseOpen(false)}
      />
    </>
  );
}
