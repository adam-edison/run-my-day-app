import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { Pressable, StyleSheet, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { LabelFoldButtonProps } from '../label-row.domain';

export function LabelFoldButton({
  row: { label, hasNested, isCollapsed },
  onToggle,
}: LabelFoldButtonProps) {
  const { mutedForeground } = useThemeColors();
  const Arrow = isCollapsed ? ChevronRight : ChevronDown;

  if (label.kind === 'category') {
    return <View style={styles.categorySpace} />;
  }

  if (!hasNested) {
    return <View style={styles.fold} />;
  }

  return (
    <Pressable
      role="button"
      aria-label={`${isCollapsed ? 'Expand' : 'Collapse'} ${label.name}`}
      aria-expanded={!isCollapsed}
      style={styles.fold}
      onPress={() => onToggle(label.id)}
    >
      <Arrow size={16} color={mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fold: { alignItems: 'center', justifyContent: 'center', width: 24, height: 44 },
  categorySpace: { width: 6 },
});
