import { ChoiceField } from '../../form/components/ChoiceField.component';
import type { RepeatFieldProps } from '../repeat.domain';

export function RepeatField({
  preset,
  choices,
  boxText,
  buttonRef,
  canEdit,
  onChoosePreset,
}: RepeatFieldProps) {
  return (
    <ChoiceField
      label="Repeat"
      buttonRef={buttonRef}
      choices={choices}
      selectedValue={preset}
      emptyLabel="Does not repeat"
      shownValue={boxText}
      disabled={!canEdit}
      isStacked
      clear={
        preset === 'none'
          ? undefined
          : { label: 'Remove the repeat', onPress: () => onChoosePreset('none') }
      }
      onChoose={onChoosePreset}
    />
  );
}
