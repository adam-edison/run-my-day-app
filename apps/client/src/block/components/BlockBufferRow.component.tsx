import { maxBufferMinutes } from '@run-my-day/core/block';
import Hourglass from 'lucide-react-native/icons/hourglass';

import { NumberDialog } from '../../form/components/NumberDialog.component';
import { useWholeNumberDialog } from '../../form/hooks/use-whole-number-dialog.hook';
import { DetailRow } from '../../layout/components/DetailRow.component';
import { DetailIcon } from '../../task/components/DetailIcon.component';
import type { BlockBufferRowProps } from '../block.domain';

export function BlockBufferRow({ bufferMinutes, canEdit, onChangeBuffer }: BlockBufferRowProps) {
  const { open, dialogProps } = useWholeNumberDialog({
    value: bufferMinutes,
    largestValue: maxBufferMinutes,
    onSave: onChangeBuffer,
  });

  return (
    <>
      <DetailRow
        label="Buffer"
        value={`${bufferMinutes} min`}
        icon={<DetailIcon icon={Hourglass} />}
        arrow="dialog"
        canPress={canEdit}
        onPress={open}
      />
      <NumberDialog {...dialogProps} title="Buffer" fieldLabel="Buffer" unit="min" />
    </>
  );
}
