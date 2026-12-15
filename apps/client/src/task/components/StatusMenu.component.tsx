import { taskStatusLabels, taskStatusSchema } from '@run-my-day/core/task';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';

import { Menu } from '../../layout/components/Menu.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useSlideIn } from '../../theme/hooks/use-slide-in.hook';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import {
  fontFamily,
  fontSize,
  iconStrokeWidth,
  radius,
  slideInDistance,
  spacing,
} from '../../theme/theme.domain';
import type { StatusMenuProps } from '../task.domain';
import { CancelRepeatingTaskConfirmation } from './CancelRepeatingTaskConfirmation.component';
import { CompleteTaskConfirmation } from './CompleteTaskConfirmation.component';
import { TaskStatusIcon } from './TaskStatusIcon.component';

export function StatusMenu({
  status,
  isRepeating,
  canEdit,
  canComplete,
  isSlidingIn,
  onChangeStatus,
  onCompleteTask,
}: StatusMenuProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const menu = useMenuAnchor();
  const label = taskStatusLabels[status];
  const canChoose = canEdit && status !== 'done';
  const [isConfirmingComplete, setIsConfirmingComplete] = useState(false);
  const [isConfirmingCancel, setIsConfirmingCancel] = useState(false);
  const slide = useSlideIn(isSlidingIn);
  const slideStyle = {
    opacity: slide,
    transform: [
      { translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [slideInDistance, 0] }) },
    ],
  };

  return (
    <View style={styles.row}>
      <ThemedText variant="label">Status</ThemedText>
      <Pressable
        role="button"
        aria-label={`Status, ${label}`}
        aria-haspopup="menu"
        aria-expanded={menu.isOpen}
        disabled={!canChoose}
        style={styles.trigger}
        onPress={menu.open}
      >
        <Animated.View style={[styles.current, isSlidingIn && slideStyle]}>
          <TaskStatusIcon status={status} />
          <Text style={styles.triggerLabel}>{label}</Text>
        </Animated.View>
        {canChoose && (
          <ChevronDown
            size={15}
            color={colors.mutedForeground}
            strokeWidth={iconStrokeWidth}
            aria-hidden
          />
        )}
      </Pressable>
      <Menu
        label="Status"
        isOpen={menu.isOpen}
        anchor={menu.anchor}
        footer={
          <ThemedText variant="muted" style={styles.hint}>
            A task becomes Done when each of its steps is done or skipped, and at least one is done.
          </ThemedText>
        }
        onClose={menu.close}
      >
        {taskStatusSchema.options.map(option => (
          <MenuItem
            key={option}
            label={taskStatusLabels[option]}
            leading={<TaskStatusIcon status={option} />}
            isChosen={option === status}
            isDisabled={option === 'done' && !canComplete}
            onPress={() => {
              menu.close();

              if (option === status) {
                return;
              }

              if (option === 'done') {
                setIsConfirmingComplete(true);
              } else if (option === 'canceled' && isRepeating) {
                setIsConfirmingCancel(true);
              } else {
                onChangeStatus(option);
              }
            }}
          />
        ))}
      </Menu>
      <CompleteTaskConfirmation
        isOpen={isConfirmingComplete}
        onConfirm={() => {
          setIsConfirmingComplete(false);
          onCompleteTask();
        }}
        onCancel={() => setIsConfirmingComplete(false)}
      />
      <CancelRepeatingTaskConfirmation
        isOpen={isConfirmingCancel}
        onConfirm={() => {
          setIsConfirmingCancel(false);
          onChangeStatus('canceled');
        }}
        onCancel={() => setIsConfirmingCancel(false)}
      />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
  },
  current: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  triggerLabel: {
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
  },
  hint: { maxWidth: 260, paddingHorizontal: spacing.md, fontSize: fontSize.caption },
}));
