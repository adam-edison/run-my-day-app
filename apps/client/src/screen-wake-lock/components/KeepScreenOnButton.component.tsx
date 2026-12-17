import Info from 'lucide-react-native/icons/info';
import Lightbulb from 'lucide-react-native/icons/lightbulb';
import LightbulbOff from 'lucide-react-native/icons/lightbulb-off';
import { View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { Popover } from '../../layout/components/Popover.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { KeepScreenOnButtonProps } from '../screen-wake-lock.domain';

export function KeepScreenOnButton({ screenOn }: KeepScreenOnButtonProps) {
  const styles = useStyles();

  return (
    <View style={styles.row}>
      {screenOn.isRefused && <RefusalInfo />}
      <IconButton
        label="Keep screen awake"
        icon={screenOn.isOn ? Lightbulb : LightbulbOff}
        isPressed={screenOn.isOn}
        onPress={screenOn.toggle}
      />
    </View>
  );
}

function RefusalInfo() {
  const overlay = useMenuAnchor();

  return (
    <>
      <IconButton
        label="Why the screen may turn off"
        icon={Info}
        tone="destructive"
        onPress={overlay.open}
      />
      <Popover isOpen={overlay.isOpen} anchor={overlay.anchor} onClose={overlay.close}>
        <ThemedText>
          The app could not keep the screen on, so it may turn off during this run.
        </ThemedText>
      </Popover>
    </>
  );
}

const useStyles = themedStyles(() => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
}));
