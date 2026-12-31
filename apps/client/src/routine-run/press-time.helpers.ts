import type { GestureResponderEvent } from 'react-native';

export function toPressTime({ nativeEvent, timeStamp }: GestureResponderEvent): number {
  const { timestamp }: { timestamp?: number } = nativeEvent;
  return timestamp ?? timeStamp;
}
