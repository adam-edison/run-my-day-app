import Pause from 'lucide-react-native/icons/pause';
import Play from 'lucide-react-native/icons/play';
import SkipBack from 'lucide-react-native/icons/skip-back';
import SkipForward from 'lucide-react-native/icons/skip-forward';
import { Pressable, StyleSheet, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { MusicButtonsProps } from '../music-player.domain';

const smallIcon = { size: 19, strokeWidth: iconStrokeWidth };
const largeIcon = { size: 22, strokeWidth: 2.25 };

export function MusicButtons({ isPlaying, isDisabled, send }: MusicButtonsProps) {
  const { foreground } = useThemeColors();
  const ToggleIcon = isPlaying ? Pause : Play;
  const buttonStyle = [styles.button, isDisabled && styles.disabledButton];

  return (
    <View style={styles.buttons}>
      <Pressable
        role="button"
        aria-label="Previous track"
        disabled={isDisabled}
        style={buttonStyle}
        onPress={() => send({ type: 'previousRequested' })}
      >
        <SkipBack {...smallIcon} color={foreground} aria-hidden />
      </Pressable>
      <Pressable
        role="button"
        aria-label={isPlaying ? 'Pause the music' : 'Play the music'}
        disabled={isDisabled}
        style={buttonStyle}
        onPress={() => send({ type: isPlaying ? 'pauseRequested' : 'playRequested' })}
      >
        <ToggleIcon {...largeIcon} color={foreground} aria-hidden />
      </Pressable>
      <Pressable
        role="button"
        aria-label="Next track"
        disabled={isDisabled}
        style={buttonStyle}
        onPress={() => send({ type: 'nextRequested' })}
      >
        <SkipForward {...smallIcon} color={foreground} aria-hidden />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  buttons: { flexDirection: 'row', flexShrink: 0 },
  button: { alignItems: 'center', justifyContent: 'center', width: 40, height: 40 },
  disabledButton: { opacity: 0.42 },
});
