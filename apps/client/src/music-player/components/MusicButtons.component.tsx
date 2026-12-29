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

export function MusicButtons({ isPlaying, isInSheet = false, send }: MusicButtonsProps) {
  const { foreground } = useThemeColors();
  const ToggleIcon = isPlaying ? Pause : Play;
  const toggleIcon = isInSheet ? smallIcon : largeIcon;
  const buttonStyle = isInSheet ? styles.sheetButton : styles.barButton;

  return (
    <View style={isInSheet ? styles.sheetButtons : styles.barButtons}>
      <Pressable
        role="button"
        aria-label="Previous track"
        style={buttonStyle}
        onPress={() => send({ type: 'previousRequested' })}
      >
        <SkipBack {...smallIcon} color={foreground} aria-hidden />
      </Pressable>
      <Pressable
        role="button"
        aria-label={isPlaying ? 'Pause the music' : 'Play the music'}
        style={buttonStyle}
        onPress={() => send({ type: isPlaying ? 'pauseRequested' : 'playRequested' })}
      >
        <ToggleIcon {...toggleIcon} color={foreground} aria-hidden />
      </Pressable>
      <Pressable
        role="button"
        aria-label="Next track"
        style={buttonStyle}
        onPress={() => send({ type: 'nextRequested' })}
      >
        <SkipForward {...smallIcon} color={foreground} aria-hidden />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  barButtons: { flexDirection: 'row', flexShrink: 0 },
  barButton: { alignItems: 'center', justifyContent: 'center', width: 40, height: 40 },
  sheetButtons: { flexDirection: 'row', flexShrink: 0, gap: 8 },
  sheetButton: { alignItems: 'center', justifyContent: 'center', width: 42, height: 44 },
});
