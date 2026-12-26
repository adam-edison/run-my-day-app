import { Pressable } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import type { StepActionButtonProps } from '../step.domain';

export function StepActionButton({ label, canEdit, onPress, children }: StepActionButtonProps) {
  const styles = useStyles();

  return (
    <Pressable
      role="button"
      aria-label={label}
      disabled={!canEdit}
      style={[styles.button, !canEdit && styles.disabledButton]}
      onPress={onPress}
    >
      {children}
    </Pressable>
  );
}

const useStyles = themedStyles(() => ({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minWidth: 32,
    height: 32,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.base,
  },
  disabledButton: { opacity: 0.4 },
}));
