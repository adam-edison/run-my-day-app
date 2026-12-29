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

export function MusicButtons({ isPlaying, send }: MusicButtonsProps) {
  const { foreground } = useThemeColors();
  const ToggleIcon = isPlaying ? Pause : Play;

  return (
    <View style={styles.buttons}>
      <Pressable
        role="button"
        aria-label="Previous track"
        style={styles.button}
        onPress={() => send({ type: 'previousRequested' })}
      >
        <SkipBack {...smallIcon} color={foreground} aria-hidden />
      </Pressable>
      <Pressable
        role="button"
        aria-label={isPlaying ? 'Pause the music' : 'Play the music'}
        style={styles.button}
        onPress={() => send({ type: isPlaying ? 'pauseRequested' : 'playRequested' })}
      >
        <ToggleIcon {...largeIcon} color={foreground} aria-hidden />
      </Pressable>
      <Pressable
        role="button"
        aria-label="Next track"
        style={styles.button}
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
});
