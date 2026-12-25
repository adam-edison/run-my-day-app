import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import {
  GROUP_BORDER_WIDTH,
  GROUP_END_ROOM,
  GROUP_RIGHT_INSET,
  GROUP_ROW_GAP,
  GROUP_RULE_GAP,
  GROUP_RULE_INSET,
  type StepGroupFrameProps,
} from '../step-list-row.domain';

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
        part === 'bottom' && styles.room,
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
    borderLeftWidth: GROUP_BORDER_WIDTH,
    borderRightWidth: GROUP_BORDER_WIDTH,
    borderStyle: 'dashed',
    borderColor: colors.mutedForeground,
  },
  top: {
    borderTopWidth: GROUP_BORDER_WIDTH,
    borderTopLeftRadius: radius.base,
    borderTopRightRadius: radius.base,
  },
  bottom: {
    minHeight: spacing.sm,
    borderBottomWidth: GROUP_BORDER_WIDTH,
    borderBottomLeftRadius: radius.base,
    borderBottomRightRadius: radius.base,
  },
  room: { minHeight: GROUP_END_ROOM },
  selected: {
    borderStyle: 'solid',
    borderColor: colors.primary,
    backgroundColor: colors.stripe,
  },
  inside: { flexDirection: 'row', gap: GROUP_RULE_GAP, paddingLeft: GROUP_RULE_INSET },
  rule: { width: GROUP_BORDER_WIDTH, backgroundColor: colors.border },
  content: {
    flex: 1,
    minWidth: 0,
    paddingRight: GROUP_RIGHT_INSET,
    paddingBottom: GROUP_ROW_GAP,
  },
}));
