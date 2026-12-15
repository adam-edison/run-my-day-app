import GripVertical from 'lucide-react-native/icons/grip-vertical';
import { StyleSheet, View } from 'react-native';
import Sortable from 'react-native-sortables';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { RowDragHandleProps } from '../form.domain';

export function RowDragHandle({ name, height, isDraggable }: RowDragHandleProps) {
  const colors = useThemeColors();

  return (
    <Sortable.Handle mode={isDraggable ? 'draggable' : 'non-draggable'}>
      <View aria-label={`Move ${name}`} style={[styles.handle, { height }]}>
        <GripVertical
          size={16}
          color={colors.mutedForeground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
      </View>
    </Sortable.Handle>
  );
}

const styles = StyleSheet.create({
  handle: { alignItems: 'center', justifyContent: 'center', width: 28 },
});
