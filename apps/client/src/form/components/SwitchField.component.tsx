import { Pressable, StyleSheet } from 'react-native';

import type { SwitchFieldProps } from '../form.domain';
import { SwitchMark } from './SwitchMark.component';

export function SwitchField({
  label,
  isOn,
  isDisabled = false,
  children,
  onChange,
}: SwitchFieldProps) {
  return (
    <Pressable
      role="switch"
      aria-label={label}
      aria-checked={isOn}
      disabled={isDisabled}
      style={[styles.field, isDisabled && styles.disabled]}
      onPress={() => onChange(!isOn)}
    >
      {children}
      <SwitchMark isOn={isOn} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  disabled: { opacity: 0.42 },
});
