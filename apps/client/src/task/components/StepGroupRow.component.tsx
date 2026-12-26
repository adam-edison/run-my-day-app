import { formatGroupEstimate, toGroupEstimateSeconds } from '@run-my-day/core/task';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import Layers from 'lucide-react-native/icons/layers';
import { Pressable, Text, View } from 'react-native';

import { MoveButtons } from '../../form/components/MoveButtons.component';
import { RowDragHandle } from '../../form/components/RowDragHandle.component';
import { RowSelectToggle } from '../../form/components/RowSelectToggle.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import { rowFirstLineHeight } from '../step.domain';
import type { StepGroupRowProps } from '../step-list-row.domain';
import { toMoveHandlers } from '../step-move.helpers';
import { RowTitleField } from './RowTitleField.component';
import { StepLoopButton } from './StepLoopButton.component';

export function StepGroupRow({ row, list }: StepGroupRowProps) {
  const { group, isOpen } = row;
  const { steps, canEditSteps, isSelecting, isSortable, selectedKeys, stepActions } = list;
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
            height={rowFirstLineHeight}
            onToggle={() => stepActions.toggleStep(group.key)}
          />
        ) : (
          <RowDragHandle
            name={name}
            height={rowFirstLineHeight}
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
        <RowTitleField
          label="Group name"
          placeholder="Group name"
          value={group.name}
          canEdit={canEditSteps}
          onChange={value => stepActions.renameGroup(group.key, value)}
        />
        <ThemedText variant="muted" style={styles.estimate}>
          {formatGroupEstimate(estimateSeconds)}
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
  mainLine: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs },
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 24,
    height: 24,
    marginVertical: (rowFirstLineHeight - 24) / 2,
    borderWidth: 1.5,
    borderColor: colors.input,
    borderRadius: radius.base,
  },
  collapse: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: rowFirstLineHeight,
  },
  settings: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  estimate: { fontSize: fontSize.caption, lineHeight: rowFirstLineHeight },
  actionLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: {
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.base,
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.caption,
  },
}));
