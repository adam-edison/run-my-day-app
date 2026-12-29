import { toPlaylistTrackTitle } from '@run-my-day/core/playlist';
import Music from 'lucide-react-native/icons/music';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius } from '../../theme/theme.domain';
import type { PlayingMusicProps } from '../music-player.domain';
import { MusicButtons } from './MusicButtons.component';
import { NowPlayingSheet } from './NowPlayingSheet.component';
import { SeekSlider } from './SeekSlider.component';

export function PlayingMusicBar({ current, state, send }: PlayingMusicProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const { track } = current;
  const title = toPlaylistTrackTitle(track);
  const artist = track.artist ?? 'No artist';

  return (
    <View role="group" aria-label="Music bar" style={styles.bar}>
      <Pressable
        aria-hidden
        tabIndex={-1}
        style={styles.cover}
        onPress={() => setIsSheetOpen(true)}
      >
        <Music size={20} color={colors.foreground} strokeWidth={iconStrokeWidth} />
      </Pressable>
      <View style={styles.contents}>
        <View style={styles.player}>
          <Pressable
            role="button"
            aria-label={`Open Now playing, ${title}, ${artist}`}
            aria-haspopup="dialog"
            style={styles.names}
            onPress={() => setIsSheetOpen(true)}
          >
            <ThemedText numberOfLines={1} style={styles.title}>
              {title}
            </ThemedText>
            <ThemedText variant="muted" numberOfLines={1} style={styles.artist}>
              {artist}
            </ThemedText>
          </Pressable>
          <MusicButtons isPlaying={state.isPlaying} send={send} />
        </View>
        <SeekSlider lengthInSeconds={track.lengthInSeconds} />
      </View>
      <NowPlayingSheet
        current={current}
        state={state}
        send={send}
        isOpen={isSheetOpen}
        onClose={() => setIsSheetOpen(false)}
      />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 66,
    paddingLeft: 8,
    paddingRight: 4,
    borderTopWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  cover: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 48,
    height: 48,
    borderRadius: radius.base,
    backgroundColor: colors.repeatDay,
  },
  contents: { flex: 1, minWidth: 0 },
  player: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 40 },
  names: { flex: 1, minWidth: 0 },
  title: { fontFamily: fontFamily.semibold, fontSize: fontSize.button, lineHeight: 19 },
  artist: { fontSize: fontSize.caption, lineHeight: 16 },
}));
