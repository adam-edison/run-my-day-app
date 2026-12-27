import { Pressable, StyleSheet } from 'react-native';

import type { RowSelectToggleProps } from '../row-controls.domain';
import { useSpaceToggle } from '../hooks/use-space-toggle.hook';
import { TickBox } from './TickBox.component';

export function RowSelectToggle({ name, isSelected, height, onToggle }: RowSelectToggleProps) {
  const toggleRef = useSpaceToggle(onToggle);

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

const styles = StyleSheet.create({
  toggle: { alignItems: 'center', justifyContent: 'center', width: 28 },
});
