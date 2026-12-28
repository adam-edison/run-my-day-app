import GripVertical from 'lucide-react-native/icons/grip-vertical';
import { useRef } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Sortable from 'react-native-sortables';

import type { ViewElement } from '../../layout/layout.domain';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import { dragHandleWidth, type RowDragHandleProps } from '../row-controls.domain';
import { useElementKeyDown } from '../hooks/use-element-key-down.hook';

export function RowDragHandle({
  name,
  height,
  isDraggable,
  isSortable = true,
  onMove,
  onIndent,
}: RowDragHandleProps) {
  const colors = useThemeColors();
  const handleRef = useRef<ViewElement>(null);
  const move = isDraggable ? onMove : undefined;
  const indent = isDraggable ? onIndent : undefined;
  useElementKeyDown({ elementRef: handleRef, onKeyDown: move && toAltArrowMove(move, indent) });

  const handle = (
    <View
      ref={handleRef}
      aria-label={`Move ${name}`}
      focusable={move !== undefined}
      aria-keyshortcuts={move === undefined ? undefined : toShortcuts(indent !== undefined)}
      accessibilityActions={move === undefined ? undefined : MOVE_ACTIONS}
      onAccessibilityAction={event => move?.(event.nativeEvent.actionName === 'moveUp' ? -1 : 1)}
      style={[styles.handle, { height }]}
    >
      <GripVertical
        size={16}
        color={colors.mutedForeground}
        strokeWidth={iconStrokeWidth}
        aria-hidden
      />
    </View>
  );

  if (!isDraggable || !isSortable) {
    return handle;
  }

  return <Sortable.Handle>{handle}</Sortable.Handle>;
}

function toAltArrowMove(move: (offset: number) => void, indent?: (levels: number) => void) {
  return (event: KeyboardEvent) => {
    const offset = OFFSETS[event.key];
    const levels = LEVELS[event.key];

    if (event.altKey && offset !== undefined) {
      event.preventDefault();
      move(offset);
    }

    if (event.altKey && levels !== undefined && indent !== undefined) {
      event.preventDefault();
      indent(levels);
    }
  };
}

function toShortcuts(canIndent: boolean): string {
  const moves = 'Alt+ArrowUp Alt+ArrowDown';
  return canIndent ? `${moves} Alt+ArrowLeft Alt+ArrowRight` : moves;
}

const LEVELS: Partial<Record<string, number>> = { ArrowLeft: -1, ArrowRight: 1 };

const OFFSETS: Partial<Record<string, number>> = { ArrowUp: -1, ArrowDown: 1 };

const MOVE_ACTIONS = [
  { name: 'moveUp', label: 'Move up' },
  { name: 'moveDown', label: 'Move down' },
];

const styles = StyleSheet.create({
  handle: {
    alignItems: 'center',
    justifyContent: 'center',
    width: dragHandleWidth,
    touchAction: 'none',
    userSelect: 'none',
  } as ViewStyle,
});
