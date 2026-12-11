import { formatEstimate } from '@run-my-day/core/task';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import GripVertical from 'lucide-react-native/icons/grip-vertical';
import Trash2 from 'lucide-react-native/icons/trash-2';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import Sortable from 'react-native-sortables';

import { IconButton } from '../../form/components/IconButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import {
  fontFamily,
  fontSize,
  iconStrokeWidth,
  radius,
  rowMinHeight,
  spacing,
} from '../../theme/theme.domain';
import type { StepRowProps } from '../task.domain';

export function StepRow({
  step,
  index,
  stepCount,
  canEdit,
  onRenameStep,
  onOpenEstimate,
  onMoveStep,
  onDeleteStep,
}: StepRowProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const position = index + 1;
  const name = step.title.trim() === '' ? `step ${position}` : step.title.trim();
  const estimate = formatEstimate(step.estimateSeconds);
  const [titleHeight, setTitleHeight] = useState<number | undefined>(undefined);

  return (
    <View role="listitem" style={styles.row}>
      <View style={styles.mainLine}>
        <Sortable.Handle>
          <View aria-label={`Move ${name}`} style={styles.handle}>
            <GripVertical
              size={16}
              color={colors.mutedForeground}
              strokeWidth={iconStrokeWidth}
              aria-hidden
            />
          </View>
        </Sortable.Handle>
        <ThemedText variant="muted" aria-hidden style={styles.number}>
          {position}
        </ThemedText>
        <TextInput
          aria-label={`Step ${position}`}
          placeholder="Step title"
          placeholderTextColor={colors.mutedForeground}
          value={step.title}
          editable={canEdit}
          multiline
          numberOfLines={1}
          submitBehavior="blurAndSubmit"
          style={[styles.title, { height: titleHeight }]}
          onContentSizeChange={({ nativeEvent }) => setTitleHeight(nativeEvent.contentSize.height)}
          onChangeText={title => onRenameStep(step.key, title)}
        />
        <Pressable
          role="button"
          aria-label={`Change the length of ${name}, ${estimate}`}
          disabled={!canEdit}
          style={styles.estimateButton}
          onPress={() => onOpenEstimate(step.key)}
        >
          <ThemedText variant="muted" style={styles.estimate}>
            {estimate}
          </ThemedText>
        </Pressable>
      </View>
      <View style={styles.actions}>
        <IconButton
          label={`Move ${name} up`}
          icon={ChevronUp}
          disabled={!canEdit || index === 0}
          onPress={() => onMoveStep(step.key, index - 1)}
        />
        <IconButton
          label={`Move ${name} down`}
          icon={ChevronDown}
          disabled={!canEdit || position === stepCount}
          onPress={() => onMoveStep(step.key, index + 1)}
        />
        <IconButton
          label={`Delete ${name}`}
          icon={Trash2}
          disabled={!canEdit}
          onPress={() => onDeleteStep(step.key)}
        />
      </View>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    gap: spacing.xs,
    minHeight: rowMinHeight,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
  },
  mainLine: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.xs },
  handle: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 32,
    borderRadius: radius.pill,
  },
  title: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 6,
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
  },
  number: { minWidth: 16, fontSize: fontSize.caption, textAlign: 'right' },
  estimateButton: {
    justifyContent: 'center',
    minHeight: 32,
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.pill,
  },
  estimate: { fontSize: fontSize.caption },
}));
