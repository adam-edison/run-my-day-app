import { useRef } from 'react';
import { Pressable, View } from 'react-native';

import type { ViewElement } from '../../layout/layout.domain';

import { themedStyles } from '../../theme/themed-styles.hook';
import { radius } from '../../theme/theme.domain';
import type { RowSelectToggleProps } from '../row-controls.domain';
import { useElementKeyDown } from '../hooks/use-element-key-down.hook';

export function RowSelectToggle({ name, isSelected, height, onToggle }: RowSelectToggleProps) {
  const styles = useStyles();
  const toggleRef = useRef<ViewElement>(null);
  useElementKeyDown({ elementRef: toggleRef, onKeyDown: toSpaceToggle(onToggle) });

  return (
    <Pressable
      ref={toggleRef}
      role="checkbox"
      aria-label={`Select ${name}`}
      aria-checked={isSelected}
      style={[styles.toggle, { height }]}
      onPress={onToggle}
    >
      <View style={[styles.circle, isSelected && styles.selectedCircle]} />
    </Pressable>
  );
}

function toSpaceToggle(onToggle: () => void) {
  return (event: KeyboardEvent) => {
    if (event.key === ' ') {
      event.preventDefault();
      onToggle();
    }
  };
}

const useStyles = themedStyles(colors => ({
  circle: {
    width: 18,
    height: 18,
    borderWidth: 1.5,
    borderColor: colors.mutedForeground,
    borderRadius: radius.pill,
  },
  selectedCircle: { borderColor: colors.primary, backgroundColor: colors.primary },
  toggle: { alignItems: 'center', justifyContent: 'center', width: 28 },
}));
