import { useRef } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import type { ViewElement } from '../../layout/layout.domain';

import type { RowSelectToggleProps } from '../row-controls.domain';
import { useElementKeyDown } from '../hooks/use-element-key-down.hook';
import { TickBox } from './TickBox.component';

export function RowSelectToggle({ name, isSelected, height, onToggle }: RowSelectToggleProps) {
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
      <TickBox isChecked={isSelected} />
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

const styles = StyleSheet.create({
  toggle: { alignItems: 'center', justifyContent: 'center', width: 28 },
});
