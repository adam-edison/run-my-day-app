import type { PressEvent } from '../form/button.domain';

export function toPressTime({ nativeEvent, timeStamp }: PressEvent): number {
  const { timestamp }: { timestamp?: number } = nativeEvent ?? {};
  return timestamp ?? timeStamp;
}
