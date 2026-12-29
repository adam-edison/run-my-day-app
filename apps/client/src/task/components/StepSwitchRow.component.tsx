import { Pressable } from 'react-native';

import { SwitchMark } from '../../form/components/SwitchMark.component';
import { SettingRow } from '../../layout/components/SettingRow.component';
import type { StepSwitchRowProps } from '../step-dialog.domain';

export function StepSwitchRow({ label, note, isOn, canEdit, onChange }: StepSwitchRowProps) {
  return (
    <Pressable
      role="switch"
      aria-label={label}
      aria-checked={isOn}
      disabled={!canEdit}
      onPress={() => onChange(!isOn)}
    >
      <SettingRow label={label} note={note}>
        <SwitchMark isOn={isOn} />
      </SettingRow>
    </Pressable>
  );
}
