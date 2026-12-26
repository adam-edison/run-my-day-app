import { formatEstimate, toCountText } from '@run-my-day/core/task';
import IterationCw from 'lucide-react-native/icons/iteration-cw';
import Timer from 'lucide-react-native/icons/timer';
import { useState } from 'react';

import { AddFormFrame } from '../../form/components/AddFormFrame.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { StepAddFormProps } from '../step-adder.domain';
import type { StepDigitEntry } from '../step-dialog.domain';
import { QuickAddChip } from './QuickAddChip.component';
import { StepDigitDialogs } from './StepDigitDialogs.component';

export function StepAddForm({ kind, isShown, draft, onChange, onClear, onAdd }: StepAddFormProps) {
  const colors = useThemeColors();
  const [openEntry, setOpenEntry] = useState<StepDigitEntry | null>(null);
  const { title, estimateSeconds, loopCount } = draft;
  const isGroup = kind === 'group';
  const iconProps = {
    size: 15,
    color: colors.mutedForeground,
    strokeWidth: iconStrokeWidth,
    'aria-hidden': true,
  };

  return (
    <AddFormFrame
      label={isGroup ? 'Add a step group' : 'Add a step'}
      fieldLabel={isGroup ? 'Group name' : 'Step name'}
      placeholder={isGroup ? 'Name a step group' : 'Name a step'}
      addLabel={isGroup ? 'Add step group' : 'Add step'}
      isShown={isShown}
      title={title}
      onChangeTitle={value => onChange({ title: value })}
      onClear={onClear}
      onAdd={() => {
        if (title.trim() !== '') {
          onAdd(false);
        }
      }}
      onAddAndOpen={() => onAdd(true)}
    >
      {!isGroup && (
        <QuickAddChip
          label="Length"
          leading={<Timer {...iconProps} />}
          text={formatEstimate(estimateSeconds)}
          canChoose
          onPress={() => setOpenEntry('length')}
        />
      )}
      <QuickAddChip
        label="Loops"
        leading={<IterationCw {...iconProps} />}
        text={toCountText(loopCount, 'loop')}
        canChoose
        onPress={() => setOpenEntry('loops')}
      />
      <StepDigitDialogs
        openEntry={openEntry}
        name={title}
        isGroup={isGroup}
        onChooseLength={value => onChange({ estimateSeconds: value })}
        onChooseLoops={value => onChange({ loopCount: value })}
        onClose={() => setOpenEntry(null)}
      />
    </AddFormFrame>
  );
}
