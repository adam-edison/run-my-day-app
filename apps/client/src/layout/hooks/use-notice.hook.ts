import type { Notice } from '../screen.domain';
import { useTimedValue } from './use-timed-value.hook';

const noticeMilliseconds = 6000;

export function useNotice(): Notice {
  const { value, show, clear } = useTimedValue<string>(noticeMilliseconds);
  return { message: value, show, close: clear };
}
