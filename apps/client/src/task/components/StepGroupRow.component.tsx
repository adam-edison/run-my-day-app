import { formatEstimate } from '@run-my-day/core/task';
import Layers from 'lucide-react-native/icons/layers';
import { Text, TextInput, View } from 'react-native';

import { RowSelectToggle } from '../../form/components/RowSelectToggle.component';
import { useEnterIgnored } from '../../form/hooks/use-enter-ignored.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, spacing } from '../../theme/theme.domain';
import type { StepGroupRowProps } from '../step.domain';
import { StepLoopButton } from './StepLoopButton.component';

const LINE_HEIGHT = 22;
const PADDING = 6;

export function StepGroupRow({
  group,
  estimateSeconds,
  canEdit,
  isSelected,
  onToggleSelected,
  onRename,
  onOpenLoops,
}: StepGroupRowProps) {
  const ignoreEnter = useEnterIgnored();
  const styles = useStyles();
  const colors = useThemeColors();
  const name = group.name.trim() === '' ? 'group' : group.name.trim();

  return (
    <View style={styles.row}>
      <View style={styles.mainLine}>
        {onToggleSelected !== null && (
          <RowSelectToggle
            name={`group ${name}`}
            isSelected={isSelected}
            height={LINE_HEIGHT + PADDING * 2}
            onToggle={() => onToggleSelected(group.key)}
          />
        )}
        <View style={styles.icon}>
          <Layers
            size={18}
            color={colors.mutedForeground}
            strokeWidth={iconStrokeWidth}
            aria-hidden
          />
        </View>
        <TextInput
          aria-label="Group name"
          placeholder="Group name"
          placeholderTextColor={colors.mutedForeground}
          value={group.name}
          editable={canEdit}
          focusable={canEdit}
          submitBehavior="submit"
          style={styles.name}
          onChangeText={value => onRename(group.key, value)}
          onKeyPress={ignoreEnter}
        />
        <ThemedText variant="muted" style={styles.estimate}>
          {formatEstimate(estimateSeconds)}
        </ThemedText>
      </View>
      <View style={styles.actionLine}>
        <Text style={styles.label}>Step group</Text>
        <StepLoopButton
          name={name}
          loopCount={group.loopCount}
          canEdit={canEdit}
          onPress={() => onOpenLoops(group.key)}
        />
      </View>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: { gap: spacing.xs, paddingHorizontal: spacing.sm, paddingVertical: spacing.sm },
  mainLine: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  icon: { justifyContent: 'center' },
  name: {
    flex: 1,
    minWidth: 0,
    margin: 0,
    paddingHorizontal: 0,
    paddingVertical: PADDING,
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    lineHeight: LINE_HEIGHT,
  },
  estimate: { fontSize: fontSize.caption },
  actionLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.caption,
  },
}));
