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
      accessibilityActions={toRowActions(move, indent)}
      onAccessibilityAction={({ nativeEvent }) => {
        const offset = ACTION_OFFSETS[nativeEvent.actionName];
        const levels = ACTION_LEVELS[nativeEvent.actionName];

        if (offset !== undefined) {
          move?.(offset);
        }

        if (levels !== undefined) {
          indent?.(levels);
        }
      }}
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

function toRowActions(move?: (offset: number) => void, indent?: (levels: number) => void) {
  if (move === undefined) {
    return undefined;
  }

  return indent === undefined ? MOVE_ACTIONS : [...MOVE_ACTIONS, ...INDENT_ACTIONS];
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

const INDENT_ACTIONS = [
  { name: 'moveIn', label: 'Move in' },
  { name: 'moveOut', label: 'Move out' },
];

const ACTION_OFFSETS: Partial<Record<string, number>> = { moveUp: -1, moveDown: 1 };

const ACTION_LEVELS: Partial<Record<string, number>> = { moveIn: 1, moveOut: -1 };

const styles = StyleSheet.create({
  handle: {
    alignItems: 'center',
    justifyContent: 'center',
    width: dragHandleWidth,
    touchAction: 'none',
    userSelect: 'none',
  } as ViewStyle,
});
