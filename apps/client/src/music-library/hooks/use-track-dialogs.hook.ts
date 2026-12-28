import type { LibraryTrack } from '@run-my-day/core/library-screen';
import { useState } from 'react';

import { useNotice } from '../../layout/hooks/use-notice.hook';
import { useNoticeToast } from '../../layout/hooks/use-notice-toast.hook';
import type { TrackDialogs } from '../track-group.domain';

export function useTrackDialogs(): TrackDialogs {
  const [openedTrack, openTrack] = useState<LibraryTrack | null>(null);
  const [pickedTrack, pickPlaylist] = useState<LibraryTrack | null>(null);
  const notice = useNotice();
  useNoticeToast(notice);

  return { openedTrack, pickedTrack, notice, openTrack, pickPlaylist };
}
