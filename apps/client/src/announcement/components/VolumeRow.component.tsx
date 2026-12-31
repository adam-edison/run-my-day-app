import { LARGEST_VOLUME } from '@run-my-day/core/announcement';
import Volume2 from 'lucide-react-native/icons/volume-2';
import { StyleSheet } from 'react-native';

import { Slider } from '../../form/components/Slider.component';
import { useSliderDrag } from '../../form/hooks/use-slider-drag.hook';
import { OptionLine } from '../../layout/components/OptionLine.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { fontSize, iconStrokeWidth } from '../../theme/theme.domain';
import type { VolumeRowProps } from '../announcement-volume.domain';

const SLIDER_HEIGHT = 44;

export function VolumeRow({ label, sliderLabel, volume, onChange, children }: VolumeRowProps) {
  const { mutedForeground } = useThemeColors();
  const slider = {
    value: volume,
    largestValue: LARGEST_VOLUME,
    onChange(value: number): void {
      const wholePercent = Math.round(value);
      onChange(wholePercent);
    },
  };
  const { shownValue, dragProps } = useSliderDrag(slider);
  const shownVolume = Math.round(shownValue);
  const volumeText = `${shownVolume}%`;

  return (
    <OptionLine isTall>
      <Volume2 size={16} color={mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
      <ThemedText style={styles.label}>{label}</ThemedText>
      <Slider
        {...slider}
        label={sliderLabel}
        value={shownVolume}
        valueText={volumeText}
        height={SLIDER_HEIGHT}
        dragProps={dragProps}
      />
      <ThemedText variant="muted" style={styles.value}>
        {volumeText}
      </ThemedText>
      {children}
    </OptionLine>
  );
}

const styles = StyleSheet.create({
  label: { marginRight: 8, fontSize: fontSize.button },
  value: {
    width: 42,
    fontSize: fontSize.label,
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
  },
});
