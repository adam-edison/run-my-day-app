import GripVertical from 'lucide-react-native/icons/grip-vertical';
import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Sortable from 'react-native-sortables';

import type { ViewElement } from '../../layout/layout.domain';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { RowDragHandleProps } from '../form.domain';
import { useAltArrowMove } from '../hooks/use-alt-arrow-move.hook';

export function RowDragHandle({ name, height, isDraggable, onMove }: RowDragHandleProps) {
  const colors = useThemeColors();
  const handleRef = useRef<ViewElement>(null);
  useAltArrowMove({ handleRef, onMove: isDraggable ? onMove : undefined });

  return (
    <Sortable.Handle mode={isDraggable ? 'draggable' : 'non-draggable'}>
      <View
        ref={handleRef}
        aria-label={`Move ${name}`}
        focusable={onMove !== undefined && isDraggable}
        style={[styles.handle, { height }]}
      >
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
