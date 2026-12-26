import Lightbulb from 'lucide-react-native/icons/lightbulb';

import { IconButton } from '../../form/components/IconButton.component';
import { SwitchMark } from '../../form/components/SwitchMark.component';
import { Menu } from '../../layout/components/Menu.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import { MutedIcon } from '../../theme/components/MutedIcon.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize } from '../../theme/theme.domain';
import type { KeepScreenOnButtonProps } from '../screen-wake-lock.domain';

export function KeepScreenOnButton({ screenOn }: KeepScreenOnButtonProps) {
  const styles = useStyles();
  const menu = useMenuAnchor();
  const hint = screenOn.isRefused
    ? 'The app could not keep the screen on, so it may turn off during this run.'
    : 'When this is off, the screen may turn off during the run.';

  return (
    <>
      <IconButton
        label="Keep screen awake"
        icon={Lightbulb}
        isInBar
        tone={screenOn.isOn ? 'plain' : 'muted'}
        menuState={menu.isOpen ? 'open' : 'closed'}
        onPress={menu.open}
      />
      <Menu
        label="Keep screen awake"
        isOpen={menu.isOpen}
        anchor={menu.anchor}
        footer={
          <ThemedText variant="muted" style={styles.hint}>
            {hint}
          </ThemedText>
        }
        onClose={menu.close}
      >
        <MenuItem
          label="Keep screen awake"
          leading={<MutedIcon icon={Lightbulb} />}
          trailing={<SwitchMark isOn={screenOn.isOn} />}
          isSwitchedOn={screenOn.isOn}
          onPress={screenOn.toggle}
        />
      </Menu>
    </>
  );
}

const useStyles = themedStyles(() => ({
  hint: { paddingHorizontal: 3, paddingBottom: 9, fontSize: fontSize.caption },
}));
