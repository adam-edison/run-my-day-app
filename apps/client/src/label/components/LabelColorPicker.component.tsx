import { labelColorSchema } from '@run-my-day/core/label';
import { Pressable, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import type { LabelColorPickerProps } from '../label.domain';
import { LABEL_COLOR_NAMES } from '../label.messages';

export function LabelColorPicker({ color, isDisabled, onChoose }: LabelColorPickerProps) {
  const styles = useStyles();
  const { labels } = useThemeColors();

  return (
    <View>
      <View style={styles.heading}>
        <ThemedText style={styles.title}>Color</ThemedText>
        <ThemedText style={styles.name}>{LABEL_COLOR_NAMES[color]}</ThemedText>
      </View>
      <View role="radiogroup" aria-label="Color" style={styles.swatches}>
        {labelColorSchema.options.map(option => (
          <Pressable
            key={option}
            role="radio"
            aria-label={LABEL_COLOR_NAMES[option]}
            aria-checked={option === color}
            disabled={isDisabled}
            style={styles.choice}
            onPress={() => onChoose(option)}
          >
            <View style={[styles.ring, option === color && styles.chosenRing]}>
              <View style={[styles.swatch, { backgroundColor: labels[option] }]} />
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  heading: { flexDirection: 'row', justifyContent: 'space-between' },
  title: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
  },
  name: { fontSize: fontSize.label },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 2, marginHorizontal: -5 },
  choice: { alignItems: 'center', justifyContent: 'center', width: '10%', height: 40 },
  ring: { padding: 2, borderWidth: 2, borderColor: 'transparent', borderRadius: 15 },
  chosenRing: { borderColor: colors.foreground },
  swatch: { width: 22, height: 22, borderRadius: 11 },
}));
