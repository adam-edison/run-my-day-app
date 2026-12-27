import { useIsFocused } from 'expo-router';

import { ClosableToast } from '../../layout/components/ClosableToast.component';
import { useScreenToast } from '../../layout/hooks/use-screen-toast.hook';
import type { PlaylistNotice } from '../playlist.domain';

export function useNoticeToast({ message, close }: PlaylistNotice): void {
  const isFocused = useIsFocused();

  useScreenToast({
    edge: 'bottom',
    contents: <ClosableToast message={isFocused ? message : null} onClose={close} />,
  });
}
