import { StyleSheet, View } from 'react-native';

import { ClosableToast } from '../../layout/components/ClosableToast.component';
import { spacing } from '../../theme/theme.domain';
import { useMusicPlayer } from '../hooks/use-music-player.hook';
import { toMusicMessageText } from '../music-player.messages';

export function MusicMessage() {
  const { state, send } = useMusicPlayer();
  const { message } = state;

  return (
    <View style={message !== null && styles.shown}>
      <ClosableToast
        message={message === null ? null : toMusicMessageText(message)}
        onClose={() => send({ type: 'messageClosed' })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  shown: { paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
});
