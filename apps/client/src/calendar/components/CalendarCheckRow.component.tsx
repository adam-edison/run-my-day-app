import { Pressable, StyleSheet } from 'react-native';

import { TickBox } from '../../form/components/TickBox.component';
import { useSpaceToggle } from '../../form/hooks/use-space-toggle.hook';
import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import type { CalendarCheckRowProps } from '../calendar.domain';

export function CalendarCheckRow({
  name,
  note,
  isChecked,
  isDisabled,
  onPress,
}: CalendarCheckRowProps) {
  const toggle = isDisabled ? () => undefined : onPress;
  const rowRef = useSpaceToggle(toggle);

  return (
    <Pressable
      ref={rowRef}
      role="checkbox"
      aria-label={note === undefined ? name : `${name}, ${note}`}
      aria-checked={isChecked}
      aria-disabled={isDisabled}
      style={[styles.row, isDisabled && styles.disabled]}
      onPress={toggle}
    >
      <ThemedText numberOfLines={1} style={styles.name}>
        {name}
      </ThemedText>
      {note !== undefined && (
        <ThemedText variant="muted" style={styles.note}>
          {note}
        </ThemedText>
      )}
      <TickBox isChecked={isChecked} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 46,
    paddingHorizontal: cardPadding,
  },
  disabled: { opacity: 0.42 },
  name: { flex: 1, minWidth: 0 },
  note: { flexShrink: 0, fontSize: 13.5 },
});
