import { Pressable } from 'react-native';

import { SettingRow } from '../../layout/components/SettingRow.component';
import type { SettingSwitchProps } from '../form.domain';
import { SwitchMark } from './SwitchMark.component';

export function SettingSwitch({ label, note, isOn, isDisabled, onChange }: SettingSwitchProps) {
  return (
    <Pressable
      role="switch"
      aria-label={label}
      aria-checked={isOn}
      disabled={isDisabled}
      onPress={() => onChange(!isOn)}
    >
      <SettingRow label={label} note={note}>
        <SwitchMark isOn={isOn} />
      </SettingRow>
    </Pressable>
  );
}
