import { ClosableToast } from '../../layout/components/ClosableToast.component';
import { useMusicPlayer } from '../hooks/use-music-player.hook';
import { toMusicMessageText } from '../music-player.messages';

export function MusicMessage() {
  const { state, send } = useMusicPlayer();
  const { message } = state;

  return (
    <ClosableToast
      message={message === null ? null : toMusicMessageText(message)}
      onClose={() => send({ type: 'messageClosed' })}
    />
  );
}
