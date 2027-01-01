import { useCallback, useRef } from 'react';
import { View, type ViewStyle } from 'react-native';

import type { ViewElement } from '../../layout/layout.domain';
import { themedStyles } from '../../theme/themed-styles.hook';
import { radius } from '../../theme/theme.domain';
import { useElementKeyDown } from '../hooks/use-element-key-down.hook';
import type { SliderProps } from '../slider.domain';
import { toActionMove, toKeyMove, toSliderValue } from '../slider.helpers';

export function Slider({
  label,
  value,
  largestValue,
  valueText,
  height,
  isDisabled = false,
  dragProps,
  onChange,
}: SliderProps) {
  const styles = useStyles();
  const sliderRef = useRef<ViewElement>(null);
  const left = `${largestValue === 0 ? 0 : (value / largestValue) * 100}%` as const;

  const moveBy = useCallback(
    (move: number) => {
      if (!isDisabled) {
        const target = toSliderValue(value + move, largestValue);
        onChange(target);
      }
    },
    [value, largestValue, isDisabled, onChange]
  );

  useElementKeyDown({
    elementRef: sliderRef,
    onKeyDown: event => {
      const move = toKeyMove(event.key);

      if (move !== 0) {
        event.preventDefault();
        moveBy(move);
      }
    },
  });

  return (
    <View
      ref={sliderRef}
      accessible
      role="slider"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.round(largestValue)}
      aria-valuenow={Math.floor(value)}
      aria-valuetext={valueText}
      aria-disabled={isDisabled}
      focusable={!isDisabled}
      accessibilityActions={moveActions}
      onAccessibilityAction={({ nativeEvent }) => {
        const move = toActionMove(nativeEvent.actionName);
        moveBy(move);
      }}
      style={[styles.slider, { height }, isDisabled && styles.disabledSlider]}
      {...dragProps}
      pointerEvents={isDisabled ? 'none' : 'auto'}
    >
      <View pointerEvents="none" style={styles.rail}>
        <View style={[styles.passed, { width: left }]} />
        <View style={[styles.thumb, { left }]} />
      </View>
    </View>
  );
}

const moveActions = [{ name: 'increment' }, { name: 'decrement' }];

const useStyles = themedStyles(colors => ({
  slider: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
    cursor: 'pointer',
    touchAction: 'none',
    userSelect: 'none',
  } as ViewStyle,
  disabledSlider: { opacity: 0.42 },
  rail: { height: 4, borderRadius: 2, backgroundColor: colors.switchOff },
  passed: { height: 4, borderRadius: 2, backgroundColor: colors.primary },
  thumb: {
    position: 'absolute',
    top: -4,
    width: 12,
    height: 12,
    marginLeft: -6,
    borderRadius: radius.round,
    backgroundColor: colors.primary,
  },
}));
