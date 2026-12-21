import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import type { StepGroupFrameProps } from '../step-list-row.domain';

const BORDER_WIDTH = 1.5;

export function StepGroupFrame({ part, isSelected, children }: StepGroupFrameProps) {
  const styles = useStyles();
  const hasTop = part === 'whole' || part === 'top';
  const hasBottom = part === 'whole' || part === 'bottom';

  return (
    <View
      style={[
        styles.frame,
        hasTop && styles.top,
        hasBottom && styles.bottom,
        isSelected && styles.selected,
      ]}
    >
      {part === 'middle' ? (
        <View style={styles.inside}>
          <View style={styles.rule} />
          <View style={styles.content}>{children}</View>
        </View>
      ) : (
        children
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  frame: {
    borderLeftWidth: BORDER_WIDTH,
    borderRightWidth: BORDER_WIDTH,
    borderStyle: 'dashed',
    borderColor: colors.mutedForeground,
  },
  top: {
    borderTopWidth: BORDER_WIDTH,
    borderTopLeftRadius: radius.row,
    borderTopRightRadius: radius.row,
  },
  bottom: {
    minHeight: spacing.sm,
    borderBottomWidth: BORDER_WIDTH,
    borderBottomLeftRadius: radius.row,
    borderBottomRightRadius: radius.row,
  },
  selected: {
    borderStyle: 'solid',
    borderColor: colors.primary,
    backgroundColor: colors.accent,
  },
  inside: { flexDirection: 'row', gap: spacing.sm, paddingLeft: spacing.md },
  rule: { width: BORDER_WIDTH, backgroundColor: colors.border },
  content: { flex: 1, minWidth: 0, paddingRight: spacing.xs, paddingBottom: spacing.xs },
}));
