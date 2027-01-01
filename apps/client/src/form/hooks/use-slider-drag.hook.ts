import { useCallback, useState } from 'react';
import type { GestureResponderEvent, LayoutChangeEvent } from 'react-native';

import type { SliderDragInput, SliderDragProps } from '../slider.domain';
import { toSliderValue } from '../slider.helpers';

export function useSliderDrag({
  value,
  largestValue,
  isDisabled = false,
  onChange,
}: SliderDragInput) {
  const [width, setWidth] = useState(0);
  const [left, setLeft] = useState(0);
  const [draggedValue, setDraggedValue] = useState<number | null>(null);
  const toValue = useCallback(
    (offset: number) => {
      const reached = width === 0 ? 0 : (offset / width) * largestValue;
      return toSliderValue(reached, largestValue);
    },
    [width, largestValue]
  );

  const dragProps: SliderDragProps = {
    onLayout: ({ nativeEvent }: LayoutChangeEvent) => setWidth(nativeEvent.layout.width),
    onStartShouldSetResponder: () => true,
    onMoveShouldSetResponder: () => true,
    onResponderTerminationRequest: () => false,
    onResponderGrant({ nativeEvent }: GestureResponderEvent): void {
      const { pageX, locationX } = nativeEvent;
      const reached = toValue(locationX);
      setLeft(pageX - locationX);
      setDraggedValue(reached);
    },
    onResponderMove({ nativeEvent }: GestureResponderEvent): void {
      const reached = toValue(nativeEvent.pageX - left);
      setDraggedValue(reached);
    },
    onResponderRelease({ nativeEvent }: GestureResponderEvent): void {
      const reached = toValue(nativeEvent.pageX - left);
      setDraggedValue(null);

      if (!isDisabled) {
        onChange(reached);
      }
    },
    onResponderTerminate: () => setDraggedValue(null),
  };
  const reachedValue = isDisabled ? value : (draggedValue ?? value);
  return { shownValue: toSliderValue(reachedValue, largestValue), dragProps };
}
