import type { DueRepeatSettingsProps } from '../repeat.domain';
import { IfMissedField } from './IfMissedField.component';
import { RepeatEndsField } from './RepeatEndsField.component';
import { RepeatField } from './RepeatField.component';

export function DueRepeatSettings({
  repeat,
  ifMissed,
  repeatEnds,
  buttonRef,
  endsRef,
  canEdit,
}: DueRepeatSettingsProps) {
  return (
    <>
      <RepeatField {...repeat} buttonRef={buttonRef} canEdit={canEdit} />
      {ifMissed !== null && <IfMissedField {...ifMissed} canEdit={canEdit} />}
      {repeatEnds !== null && (
        <RepeatEndsField {...repeatEnds} buttonRef={endsRef} canEdit={canEdit} />
      )}
    </>
  );
}
