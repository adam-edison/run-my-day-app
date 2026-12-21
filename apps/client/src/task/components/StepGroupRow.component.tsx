import { formatEstimate, toGroupEstimateSeconds } from '@run-my-day/core/task';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import Layers from 'lucide-react-native/icons/layers';
import { Pressable, Text, TextInput, View } from 'react-native';

import { MoveButtons } from '../../form/components/MoveButtons.component';
import { RowDragHandle } from '../../form/components/RowDragHandle.component';
import { RowSelectToggle } from '../../form/components/RowSelectToggle.component';
import { useEnterIgnored } from '../../form/hooks/use-enter-ignored.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { StepGroupRowProps } from '../step-list-row.domain';
import { toMoveHandlers } from '../step-move.helpers';
import { StepLoopButton } from './StepLoopButton.component';

const LINE_HEIGHT = 22;
const PADDING = 6;
const FIRST_LINE_HEIGHT = LINE_HEIGHT + PADDING * 2;

export function StepGroupRow({ row, list }: StepGroupRowProps) {
  const { group, isOpen } = row;
  const { steps, canEditSteps, isSelecting, isSortable, selectedKeys, stepActions } = list;
  const ignoreEnter = useEnterIgnored();
  const styles = useStyles();
  const colors = useThemeColors();
  const name = group.name.trim() === '' ? 'group' : group.name.trim();
  const { onMoveUp, onMoveDown } = toMoveHandlers(list, group.key);
  const { key, loopCount } = group;
  const estimateSeconds = toGroupEstimateSeconds(steps, { id: key, loopCount });
  const Chevron = isOpen ? ChevronUp : ChevronDown;

  return (
    <View style={styles.row}>
      <View style={styles.mainLine}>
        {isSelecting ? (
          <RowSelectToggle
            name={`group ${name}`}
            isSelected={selectedKeys.includes(group.key)}
            height={FIRST_LINE_HEIGHT}
            onToggle={() => stepActions.toggleStep(group.key)}
          />
        ) : (
          <RowDragHandle
            name={name}
            height={FIRST_LINE_HEIGHT}
            isDraggable
            isSortable={isSortable}
          />
        )}
        <View style={styles.tile}>
          <Layers
            size={14}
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
          editable={canEditSteps}
          focusable={canEditSteps}
          submitBehavior="submit"
          style={styles.name}
          onChangeText={value => stepActions.renameGroup(group.key, value)}
          onKeyPress={ignoreEnter}
        />
        <ThemedText variant="muted" style={styles.estimate}>
          {formatEstimate(estimateSeconds)}
        </ThemedText>
        <Pressable
          role="button"
          aria-label={isOpen ? `Collapse ${name}` : `Expand ${name}`}
          aria-expanded={isOpen}
          pointerEvents="auto"
          style={styles.collapse}
          onPress={() => list.onToggleGroupOpen(group.key)}
        >
          <Chevron size={18} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
        </Pressable>
      </View>
      <View style={styles.actionLine}>
        <View style={styles.settings}>
          <Text style={styles.label}>Step group</Text>
          <StepLoopButton
            name={name}
            loopCount={group.loopCount}
            canEdit={canEditSteps}
            onPress={() => list.onOpenGroupLoops(group.key)}
          />
        </View>
        <MoveButtons
          name={name}
          onMoveUp={canEditSteps ? onMoveUp : null}
          onMoveDown={canEditSteps ? onMoveDown : null}
        />
      </View>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: { gap: spacing.xs, paddingHorizontal: spacing.sm, paddingVertical: spacing.sm },
  mainLine: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 24,
    height: 24,
    borderWidth: 1.5,
    borderColor: colors.input,
    borderRadius: spacing.sm,
  },
  collapse: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: FIRST_LINE_HEIGHT,
  },
  settings: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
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
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.pill,
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.caption,
  },
}));
