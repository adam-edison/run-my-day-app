import { toTrackLengthText } from '@run-my-day/core/playlist';
import { StyleSheet, View } from 'react-native';

import { Slider } from '../../form/components/Slider.component';
import { useSliderDrag } from '../../form/hooks/use-slider-drag.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useMusicPlace } from '../hooks/use-music-player.hook';
import type { SeekSliderProps } from '../music-player.domain';

const SLIDER_HEIGHT = 18;

export function SeekSlider({ lengthInSeconds, isDisabled }: SeekSliderProps) {
  const { seconds, seek } = useMusicPlace();
  const place = { value: seconds, largestValue: lengthInSeconds, isDisabled, onChange: seek };
  const { shownValue, dragProps } = useSliderDrag(place);
  const wholeSeconds = Math.floor(shownValue);
  const placeText = toTrackLengthText(wholeSeconds);
  const lengthText = toTrackLengthText(lengthInSeconds);

  return (
    <View style={[styles.line, isDisabled && styles.disabledLine]}>
      <ThemedText variant="muted" style={styles.time}>
        {placeText}
      </ThemedText>
      <Slider
        label="Place in the track"
        value={shownValue}
        largestValue={lengthInSeconds}
        valueText={`${placeText} of ${lengthText}`}
        height={SLIDER_HEIGHT}
        isDisabled={isDisabled}
        dragProps={dragProps}
        onChange={seek}
      />
      <ThemedText variant="muted" style={styles.time}>
        {lengthText}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    height: SLIDER_HEIGHT,
    paddingRight: 11,
  },
  disabledLine: { opacity: 0.42 },
  time: { fontSize: 12, lineHeight: 16, fontVariant: ['tabular-nums'] },
});
