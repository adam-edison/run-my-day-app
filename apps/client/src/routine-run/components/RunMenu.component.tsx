import SkipForward from 'lucide-react-native/icons/skip-forward';
import Timer from 'lucide-react-native/icons/timer';
import { useState } from 'react';

import { MoreMenu } from '../../form/components/MoreMenu.component';
import { MenuIcon } from '../../layout/components/MenuIcon.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { usePressTime } from '../hooks/use-press-time.hook';
import type { RunMenuProps } from '../routine-run.domain';
import { RunLengthDialog } from './RunLengthDialog.component';

export function RunMenu({ onPauseFor, onSkipTask }: RunMenuProps) {
  const [isPauseOpen, setIsPauseOpen] = useState(false);
  const skipPress = usePressTime(onSkipTask);

  return (
    <>
      <MoreMenu>
        {close => (
          <>
            {onPauseFor !== undefined && (
              <MenuItem
                label="Pause for a set time"
                leading={<MenuIcon icon={Timer} />}
                onPress={() => {
                  close();
                  setIsPauseOpen(true);
                }}
              />
            )}
            <MenuItem
              label="Skip the whole task"
              leading={<MenuIcon icon={SkipForward} />}
              onPressStart={skipPress.onPressStart}
              onPress={event => {
                close();
                skipPress.onPress(event);
              }}
            />
          </>
        )}
      </MoreMenu>
      <RunLengthDialog
        title="Pause for"
        chooseLabel="Pause"
        isOpen={isPauseOpen}
        onChoose={lengthSeconds => {
          setIsPauseOpen(false);
          onPauseFor?.(lengthSeconds);
        }}
        onClose={() => setIsPauseOpen(false)}
      />
    </>
  );
}
