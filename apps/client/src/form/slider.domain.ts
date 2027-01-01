import type { GestureResponderEvent, LayoutChangeEvent } from 'react-native';

export interface SliderDragInput {
  value: number;
  largestValue: number;
  onChange: (value: number) => void;
}

export interface SliderDragProps {
  onLayout: (event: LayoutChangeEvent) => void;
  onStartShouldSetResponder: () => boolean;
  onMoveShouldSetResponder: () => boolean;
  onResponderTerminationRequest: () => boolean;
  onResponderGrant: (event: GestureResponderEvent) => void;
  onResponderMove: (event: GestureResponderEvent) => void;
  onResponderRelease: (event: GestureResponderEvent) => void;
  onResponderTerminate: () => void;
}

export interface SliderProps extends SliderDragInput {
  label: string;
  valueText: string;
  height: number;
  isDisabled?: boolean;
  dragProps: SliderDragProps;
}
