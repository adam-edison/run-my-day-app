import { toTaskEstimateText } from '@run-my-day/core/task';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import GripVertical from 'lucide-react-native/icons/grip-vertical';
import X from 'lucide-react-native/icons/x';
import { Text, View } from 'react-native';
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
import type { EntryRowProps } from '../routine.domain';

export function EntryRow({
  entry,
  index,
  entryCount,
  canEdit,
  onMoveEntry,
  onRemoveEntry,
}: EntryRowProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const position = index + 1;
  const { title, steps } = entry.task;
  const estimate = toTaskEstimateText(steps);

  return (
    <View role="listitem" style={styles.row}>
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
      <Text style={styles.title}>{title}</Text>
      <ThemedText variant="muted" style={styles.estimate}>
        {estimate}
      </ThemedText>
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
  handle: { alignItems: 'center', justifyContent: 'center', width: 28, height: 34 },
  number: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.body,
  },
  title: {
    flex: 1,
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
  },
  estimate: { paddingHorizontal: spacing.sm, fontSize: fontSize.caption },
}));
