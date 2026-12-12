import { formatEstimate } from '@run-my-day/core/task';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import Ungroup from 'lucide-react-native/icons/ungroup';
import { TextInput, View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { useSaveShortcut } from '../../form/hooks/use-save-shortcut.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, spacing } from '../../theme/theme.domain';
import type { GroupRowProps } from '../task.domain';
import { StepLoopButton } from './StepLoopButton.component';

export function GroupRow({
  group,
  position,
  estimateSeconds,
  canMoveUp,
  canMoveDown,
  canEdit,
  onSave,
  onRenameGroup,
  onOpenLoopCount,
  onUngroup,
  onMoveGroup,
}: GroupRowProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const saveOnShortcut = useSaveShortcut(onSave);
  const name = group.title.trim() === '' ? `group ${position}` : group.title.trim();

  return (
    <View role="listitem" style={styles.row}>
      <TextInput
        aria-label={`Group ${position}`}
        placeholder="Group title"
        placeholderTextColor={colors.mutedForeground}
        value={group.title}
        editable={canEdit}
        style={styles.title}
        onChangeText={title => onRenameGroup(group.key, title)}
        onKeyPress={saveOnShortcut}
      />
      <ThemedText variant="muted" style={styles.estimate}>
        {formatEstimate(estimateSeconds)}
      </ThemedText>
      <StepLoopButton
        name={name}
        loopCount={group.loopCount}
        canEdit={canEdit}
        onPress={() => onOpenLoopCount(group.key)}
      />
      <IconButton
        label={`Move ${name} up`}
        icon={ChevronUp}
        disabled={!canEdit || !canMoveUp}
        onPress={() => onMoveGroup(group.key, 'up')}
      />
      <IconButton
        label={`Move ${name} down`}
        icon={ChevronDown}
        disabled={!canEdit || !canMoveDown}
        onPress={() => onMoveGroup(group.key, 'down')}
      />
      <IconButton
        label={`Ungroup ${name}`}
        icon={Ungroup}
        disabled={!canEdit}
        onPress={() => onUngroup(group.key)}
      />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 44,
    paddingLeft: spacing.sm,
    borderLeftWidth: 2,
    borderLeftColor: colors.border,
  },
  title: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 6,
    color: colors.foreground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
  },
  estimate: { fontSize: fontSize.caption },
}));
