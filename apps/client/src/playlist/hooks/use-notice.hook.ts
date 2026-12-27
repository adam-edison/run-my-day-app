import { useTimedValue } from '../../layout/hooks/use-timed-value.hook';
import { noticeMilliseconds, type PlaylistNotice } from '../playlist.domain';

export function useNotice(): PlaylistNotice {
  const { value, show, clear } = useTimedValue<string>(noticeMilliseconds);
  return { message: value, show, close: clear };
}
