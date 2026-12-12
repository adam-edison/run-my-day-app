import type { EntryDraft } from '@run-my-day/core/routine-editor';
import { toTaskEstimateText } from '@run-my-day/core/task';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import GripVertical from 'lucide-react-native/icons/grip-vertical';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import X from 'lucide-react-native/icons/x';
import { Text, View } from 'react-native';
import Sortable from 'react-native-sortables';

import { IconButton } from '../../form/components/IconButton.component';
import { LoopCountButton } from '../../task/components/LoopCountButton.component';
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
import type { EntryRowProps } from '../routine.domain';
import { toEntrySummaryText } from '../routine.messages';

export function EntryRow({
  entry,
  index,
  entryCount,
  canEdit,
  onMoveEntry,
  onOpenLoopCount,
  onRemoveEntry,
}: EntryRowProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const position = index + 1;
  const title = toEntryTitle(entry);
  const isRoutine = 'routine' in entry;

  return (
    <View role="listitem" style={[styles.row, isRoutine && styles.routineRow]}>
      <Sortable.Handle>
        <View aria-label={`Move ${title}`} style={styles.handle}>
          <GripVertical
            size={16}
            color={colors.mutedForeground}
            strokeWidth={iconStrokeWidth}
            aria-hidden
          />
        </View>
      </Sortable.Handle>
      <Text aria-hidden style={styles.number}>
        {position}
      </Text>
      {isRoutine ? (
        <>
          <View aria-hidden style={styles.routineBadge}>
            <RefreshCw
              size={16}
              color={colors.accentForeground}
              strokeWidth={iconStrokeWidth}
              aria-hidden
            />
          </View>
          <View style={styles.routineText}>
            <Text style={styles.routineTitle}>{title}</Text>
            <ThemedText variant="muted" style={styles.caption}>
              {`Included routine · ${toEntrySummaryText(entry.routine.entries)}`}
            </ThemedText>
          </View>
        </>
      ) : (
        <>
          <Text style={styles.title}>{title}</Text>
          <ThemedText variant="muted" style={styles.estimate}>
            {toTaskEstimateText(entry.task.steps)}
          </ThemedText>
        </>
      )}
      <LoopCountButton
        name={title}
        loopCount={entry.loopCount}
        canEdit={canEdit}
        onPress={() => onOpenLoopCount(entry.key)}
      />
      <IconButton
        label={`Move ${title} up`}
        icon={ChevronUp}
        disabled={!canEdit || index === 0}
        onPress={() => onMoveEntry(entry.key, index - 1)}
      />
      <IconButton
        label={`Move ${title} down`}
        icon={ChevronDown}
        disabled={!canEdit || position === entryCount}
        onPress={() => onMoveEntry(entry.key, index + 1)}
      />
      <IconButton
        label={`Remove ${title}`}
        icon={X}
        disabled={!canEdit}
        onPress={() => onRemoveEntry(entry.key)}
      />
    </View>
  );
}

function toEntryTitle(entry: EntryDraft): string {
  return 'routine' in entry ? entry.routine.name : entry.task.title;
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: rowMinHeight,
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
  },
  routineRow: { backgroundColor: colors.muted },
  handle: { alignItems: 'center', justifyContent: 'center', width: 28, height: 34 },
  number: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.body,
  },
  routineBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 32,
    marginHorizontal: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  routineText: { flex: 1, gap: 2, paddingVertical: spacing.sm },
  title: {
    flex: 1,
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
  },
  routineTitle: {
    color: colors.foreground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
  },
  caption: { fontSize: fontSize.caption },
  estimate: { paddingHorizontal: spacing.sm, fontSize: fontSize.caption },
}));
