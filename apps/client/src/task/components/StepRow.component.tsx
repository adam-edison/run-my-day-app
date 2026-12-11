import { formatEstimate } from '@run-my-day/core/task';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import ClipboardPaste from 'lucide-react-native/icons/clipboard-paste';
import GripVertical from 'lucide-react-native/icons/grip-vertical';
import Square from 'lucide-react-native/icons/square';
import SquareCheck from 'lucide-react-native/icons/square-check';
import Trash2 from 'lucide-react-native/icons/trash-2';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Sortable from 'react-native-sortables';

import { IconButton } from '../../form/components/IconButton.component';
import { useSaveShortcut } from '../../form/hooks/use-save-shortcut.hook';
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
import { StepDoneCheckbox } from './StepDoneCheckbox.component';

const TITLE_LINE_HEIGHT = 22;
const TITLE_PADDING = 6;
const FIRST_LINE_HEIGHT = TITLE_LINE_HEIGHT + TITLE_PADDING * 2;

export function StepRow({
  step,
  index,
  stepCount,
  canEdit,
  onRenameStep,
  onSave,
  onOpenEstimate,
  onOpenTimeSpent,
  onMoveStep,
  onDeleteStep,
  isSelected,
  onToggleSelected,
  onPasteAfter,
}: StepRowProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const position = index + 1;
  const name = step.title.trim() === '' ? `step ${position}` : step.title.trim();
  const estimate = formatEstimate(step.estimateSeconds);
  const saveOnShortcut = useSaveShortcut(onSave);
  const SelectIcon = isSelected ? SquareCheck : Square;
  const isDone = step.status === 'done';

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
        <StepDoneCheckbox
          name={name}
          isDone={isDone}
          canMarkDone={canEdit && step.id !== undefined}
          height={FIRST_LINE_HEIGHT}
          onPress={() => onOpenTimeSpent(step.key)}
        />
        <Text aria-hidden style={styles.number}>
          {position}
        </Text>
        <View style={styles.titleBox}>
          <Text aria-hidden style={[styles.title, styles.titleSizer]}>
            {step.title === '' ? ' ' : step.title}
          </Text>
          <TextInput
            aria-label={`Step ${position}`}
            placeholder="Step title"
            placeholderTextColor={colors.mutedForeground}
            value={step.title}
            editable={canEdit}
            multiline
            submitBehavior="submit"
            style={[styles.title, isDone && styles.doneTitle, StyleSheet.absoluteFill]}
            onChangeText={title => onRenameStep(step.key, title)}
            onKeyPress={saveOnShortcut}
          />
        </View>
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
        <Pressable
          role="checkbox"
          aria-label={`Select ${name}`}
          aria-checked={isSelected}
          disabled={!canEdit}
          style={styles.select}
          onPress={() => onToggleSelected(step.key)}
        >
          <SelectIcon
            size={18}
            color={isSelected ? colors.foreground : colors.mutedForeground}
            strokeWidth={iconStrokeWidth}
            aria-hidden
          />
        </Pressable>
        <View style={styles.spacer} />
        {onPasteAfter !== null && (
          <IconButton
            label={`Paste after ${name}`}
            icon={ClipboardPaste}
            disabled={!canEdit}
            onPress={() => onPasteAfter(step.key)}
          />
        )}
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
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
  },
  mainLine: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  select: { alignItems: 'center', justifyContent: 'center', width: 32, height: 32 },
  spacer: { flex: 1 },
  handle: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 28,
    height: FIRST_LINE_HEIGHT,
  },
  number: {
    paddingVertical: TITLE_PADDING,
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.body,
    lineHeight: TITLE_LINE_HEIGHT,
  },
  titleBox: { flex: 1, minWidth: 0 },
  title: {
    margin: 0,
    paddingHorizontal: 0,
    paddingVertical: TITLE_PADDING,
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    lineHeight: TITLE_LINE_HEIGHT,
  },
  titleSizer: { opacity: 0 },
  doneTitle: { color: colors.mutedForeground, textDecorationLine: 'line-through' },
  estimateButton: {
    justifyContent: 'center',
    height: FIRST_LINE_HEIGHT,
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.pill,
  },
  estimate: { fontSize: fontSize.caption },
}));
