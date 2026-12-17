import Info from 'lucide-react-native/icons/info';
import Lightbulb from 'lucide-react-native/icons/lightbulb';
import LightbulbOff from 'lucide-react-native/icons/lightbulb-off';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { useCloseRequest } from '../../layout/hooks/use-close-request.hook';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { KeepScreenOnButtonProps } from '../screen-wake-lock.domain';

export function KeepScreenOnButton({ screenOn }: KeepScreenOnButtonProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const Icon = screenOn.isOn ? Lightbulb : LightbulbOff;

  return (
    <View style={styles.row}>
      {screenOn.isRefused && <RefusalInfo />}
      <Pressable
        role="button"
        aria-label="Keep screen awake"
        aria-pressed={screenOn.isOn}
        style={[styles.button, screenOn.isOn && styles.onButton]}
        onPress={screenOn.toggle}
      >
        <Icon
          size={18}
          color={screenOn.isOn ? colors.accentForeground : colors.mutedForeground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
      </Pressable>
    </View>
  );
}

function RefusalInfo() {
  const styles = useStyles();
  const colors = useThemeColors();
  const overlay = useMenuAnchor();
  const onRequestClose = useCloseRequest(overlay.isOpen, overlay.close);

  return (
    <>
      <Pressable
        role="button"
        aria-label="Why the screen may turn off"
        aria-expanded={overlay.isOpen}
        style={styles.button}
        onPress={overlay.isOpen ? overlay.close : overlay.open}
      >
        <Info size={18} color={colors.destructive} strokeWidth={iconStrokeWidth} aria-hidden />
      </Pressable>
      <Modal
        transparent
        visible={overlay.isOpen}
        animationType="none"
        onRequestClose={onRequestClose}
      >
        <Pressable aria-hidden style={StyleSheet.absoluteFill} onPress={overlay.close} />
        <View role="tooltip" style={[styles.overlay, overlay.anchor ?? styles.unmeasured]}>
          <ThemedText>
            The app could not keep the screen on, so it may turn off during this run.
          </ThemedText>
        </View>
      </Modal>
    </>
  );
}

const useStyles = themedStyles(colors => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 32,
    borderRadius: radius.pill,
  },
  onButton: { backgroundColor: colors.accent },
  unmeasured: { opacity: 0 },
  overlay: {
    position: 'absolute',
    width: 248,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
    boxShadow: colors.cardShadow,
  },
}));
