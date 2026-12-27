import { useIsFocused } from 'expo-router';

import { ClosableToast } from '../components/ClosableToast.component';
import type { Notice } from '../screen.domain';
import { useScreenToast } from './use-screen-toast.hook';

export function useNoticeToast({ message, close }: Notice): void {
  const isFocused = useIsFocused();

  useScreenToast({
    edge: 'bottom',
    contents: <ClosableToast message={isFocused ? message : null} onClose={close} />,
  });
}
