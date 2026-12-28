import { Pressable } from 'react-native';

import { TickBox } from '../../form/components/TickBox.component';
import { useSpaceToggle } from '../../form/hooks/use-space-toggle.hook';
import { ChosenMark } from '../../layout/components/ChosenMark.component';
import { usePickRowStyles } from '../hooks/use-pick-row-styles.hook';
import type { LabelPickRowProps } from '../label-picker.domain';
import { LabelPickText } from './LabelPickText.component';

export function LabelPickRow({ label, info, isChosen, role, onPress }: LabelPickRowProps) {
  const styles = usePickRowStyles();
  const rowRef = useSpaceToggle(onPress);

  return (
    <Pressable
      ref={rowRef}
      role={role}
      aria-label={label.name}
      aria-checked={isChosen}
      style={styles.row}
      onPress={onPress}
    >
      <LabelPickText label={label} info={info} />
      {role === 'checkbox' ? <TickBox isChecked={isChosen} /> : <ChosenMark isShown={isChosen} />}
    </Pressable>
  );
}
