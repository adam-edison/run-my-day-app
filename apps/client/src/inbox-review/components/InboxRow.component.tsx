import { toTaskEstimateText } from '@run-my-day/core/task';
import Check from 'lucide-react-native/icons/check';
import Ellipsis from 'lucide-react-native/icons/ellipsis';
import { Pressable, Text, View } from 'react-native';

import { Menu } from '../../layout/components/Menu.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import { TaskRow } from '../../task/components/TaskRow.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { InboxRowProps } from '../inbox-review.domain';

export function InboxRow({
  task,
  isReviewing,
  onAccept,
  onDecline,
  onMarkDuplicate,
  onSnooze,
}: InboxRowProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const menu = useMenuAnchor();
  const actions = (
    <View style={styles.actions}>
      <Pressable
        role="button"
        aria-label={`Accept ${task.title}`}
        aria-busy={isReviewing}
        disabled={isReviewing}
        style={[styles.accept, isReviewing && styles.busy]}
        onPress={onAccept}
      >
        <Check size={16} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
        <Text style={styles.acceptLabel}>Accept</Text>
      </Pressable>
      <Pressable
        role="button"
        aria-label={`More actions for ${task.title}`}
        aria-haspopup="menu"
        aria-expanded={menu.isOpen}
        disabled={isReviewing}
        style={[styles.more, isReviewing && styles.busy]}
        onPress={menu.open}
      >
        <Ellipsis
          size={18}
          color={colors.mutedForeground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
      </Pressable>
      <Menu
        label={`More actions for ${task.title}`}
        isOpen={menu.isOpen}
        anchor={menu.anchor}
        footer={null}
        onClose={menu.close}
      >
        <MenuItem label="Decline" onPress={toMenuChoice(menu.close, onDecline)} />
        <MenuItem label="Mark as duplicate" onPress={toMenuChoice(menu.close, onMarkDuplicate)} />
        <MenuItem label="Snooze" onPress={toMenuChoice(menu.close, onSnooze)} />
      </Menu>
    </View>
  );

  return <TaskRow task={task} caption={toTaskEstimateText(task.steps)} trailing={actions} />;
}

function toMenuChoice(closeMenu: () => void, action: () => void): () => void {
  return () => {
    closeMenu();
    action();
  };
}

const useStyles = themedStyles(colors => ({
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingRight: spacing.sm,
  },
  accept: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
  },
  acceptLabel: {
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.caption,
  },
  more: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 36,
    height: 36,
    borderRadius: radius.pill,
  },
  busy: { opacity: 0.5 },
}));
