import { Pressable, StyleSheet } from 'react-native';

import { OptionRow } from '../../layout/components/OptionRow.component';
import type { SwitchRowProps } from '../form.domain';
import { SwitchMark } from './SwitchMark.component';

export function SwitchRow({ label, info, isOn, isDisabled, onChange }: SwitchRowProps) {
  return (
    <Pressable
      role="switch"
      aria-label={label}
      aria-checked={isOn}
      disabled={isDisabled}
      style={isDisabled && styles.disabled}
      onPress={() => onChange(!isOn)}
    >
      <OptionRow label={label} info={info}>
        <SwitchMark isOn={isOn} />
      </OptionRow>
    </Pressable>
  );
}

const styles = StyleSheet.create({ disabled: { opacity: 0.42 } });
