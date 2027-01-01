import { formatEstimate } from '@run-my-day/core/task';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { Pressable, View } from 'react-native';

import { FormField } from '../../form/components/FormField.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { StepPartRowProps } from '../step-split.domain';
import { toPartLengthLabel, toPartNameLabel } from '../step-split.messages';

export function StepPartRow({
  part,
  place,
  error,
  isTooLong,
  onRename,
  onOpenLength,
}: StepPartRowProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <View style={styles.row}>
      <View style={styles.name}>
        <FormField
          label={toPartNameLabel(place)}
          isLabelShown={false}
          value={part.title}
          errorMessage={error}
          onChangeText={onRename}
        />
      </View>
      <Pressable
        role="button"
        aria-label={toPartLengthLabel(place, part)}
        aria-haspopup="dialog"
        style={styles.length}
        onPress={onOpenLength}
      >
        <ThemedText numberOfLines={1} style={[styles.time, isTooLong && styles.tooLong]}>
          {formatEstimate(part.estimateSeconds)}
        </ThemedText>
        <ChevronDown
          size={15}
          color={colors.mutedForeground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
      </Pressable>
    </View>
  );
}

const useStyles = themedStyles((colors, sizes) => ({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  name: { flex: 1, minWidth: 0 },
  length: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 96,
    height: sizes.inputHeight,
    paddingLeft: 12,
    paddingRight: 10,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.base,
    backgroundColor: colors.card,
  },
  time: { flexGrow: 1 },
  tooLong: { color: colors.destructive },
}));
