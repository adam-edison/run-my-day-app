import type { CatalogTrack } from '@run-my-day/core/music-library';
import type { StartSound } from '@run-my-day/core/task';

import { useAppClients } from '../../app.context';
import { useNotice } from '../../layout/hooks/use-notice.hook';
import { useNoticeToast } from '../../layout/hooks/use-notice-toast.hook';
import { toMusicMessageText } from '../../music-player/music-player.messages';

export function useStartSoundPlayer(
  trackFiles: ReadonlyMap<string, CatalogTrack>
): (sound: StartSound) => Promise<void> {
  const { announcementPlayer, stepTracks } = useAppClients();
  const notice = useNotice();
  useNoticeToast(notice);

  return async sound => {
    if (sound.type === 'announcement') {
      return;
    }

    const file = trackFiles.get(sound.id);
    const access = file === undefined ? 'allowed' : await stepTracks.requestAccess([file.folderId]);

    if (access === 'refused') {
      const text = toMusicMessageText('noAccess');
      notice.show(text);
      return;
    }

    notice.close();

    if (sound.type === 'track') {
      announcementPlayer.reloadFiles();
    }

    announcementPlayer.tryOut(sound);
  };
}
