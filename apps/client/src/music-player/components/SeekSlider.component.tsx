import { toTrackLengthText } from '@run-my-day/core/playlist';
import { useCallback, useRef } from 'react';
import { View, type ViewStyle } from 'react-native';

import { useElementKeyDown } from '../../form/hooks/use-element-key-down.hook';
import type { ViewElement } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { radius } from '../../theme/theme.domain';
import { useMusicPlace } from '../hooks/use-music-player.hook';
import { useSeekDrag } from '../hooks/use-seek-drag.hook';
import type { SeekSliderProps } from '../music-player.domain';
import { toActionMove, toKeyMove, toPlaceInTrack } from '../seek.helpers';

export function SeekSlider({ lengthInSeconds }: SeekSliderProps) {
  const styles = useStyles();
  const sliderRef = useRef<ViewElement>(null);
  const { seconds, seek } = useMusicPlace();
  const { draggedSeconds, dragProps } = useSeekDrag(lengthInSeconds, seek);
  const place = toPlaceInTrack(draggedSeconds ?? seconds, lengthInSeconds);
  const wholeSeconds = Math.floor(place);
  const placeText = toTrackLengthText(wholeSeconds);
  const lengthText = toTrackLengthText(lengthInSeconds);
  const left = `${lengthInSeconds === 0 ? 0 : (place / lengthInSeconds) * 100}%` as const;

  const moveBy = useCallback(
    (move: number) => {
      const target = toPlaceInTrack(place + move, lengthInSeconds);
      seek(target);
    },
    [place, lengthInSeconds, seek]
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
    <View style={styles.line}>
      <ThemedText variant="muted" style={styles.time}>
        {placeText}
      </ThemedText>
      <View
        ref={sliderRef}
        accessible
        role="slider"
        aria-label="Place in the track"
        aria-valuemin={0}
        aria-valuemax={Math.round(lengthInSeconds)}
        aria-valuenow={wholeSeconds}
        aria-valuetext={`${placeText} of ${lengthText}`}
        focusable
        accessibilityActions={moveActions}
        onAccessibilityAction={({ nativeEvent }) => {
          const move = toActionMove(nativeEvent.actionName);
          moveBy(move);
        }}
        style={styles.slider}
        {...dragProps}
      >
        <View pointerEvents="none" style={styles.rail}>
          <View style={[styles.passed, { width: left }]} />
          <View style={[styles.thumb, { left }]} />
        </View>
      </View>
      <ThemedText variant="muted" style={styles.time}>
        {lengthText}
      </ThemedText>
    </View>
  );
}

const moveActions = [{ name: 'increment' }, { name: 'decrement' }];

const useStyles = themedStyles(colors => ({
  line: { flexDirection: 'row', alignItems: 'center', gap: 9, height: 18, paddingRight: 11 },
  time: { fontSize: 12, lineHeight: 16, fontVariant: ['tabular-nums'] },
  slider: {
    flex: 1,
    minWidth: 0,
    height: 18,
    justifyContent: 'center',
    cursor: 'pointer',
    touchAction: 'none',
    userSelect: 'none',
  } as ViewStyle,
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
