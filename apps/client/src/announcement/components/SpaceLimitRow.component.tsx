import Gauge from 'lucide-react-native/icons/gauge';

import { NumberDialog } from '../../form/components/NumberDialog.component';
import { SettingValueButton } from '../../form/components/SettingValueButton.component';
import { toMegabytesText } from '../announcement.messages';
import { useSpaceLimitDialog } from '../hooks/use-space-limit-dialog.hook';

export function SpaceLimitRow() {
  const { spaceLimit, open, dialogProps } = useSpaceLimitDialog();

  return (
    <>
      <SettingValueButton
        icon={Gauge}
        label="Space limit"
        valueText={toMegabytesText(spaceLimit)}
        popup="dialog"
        isOpen={dialogProps.isOpen}
        isDisabled={false}
        onPress={open}
      />
      <NumberDialog {...dialogProps} title="Space limit" fieldLabel="Space limit" hasDecimals />
    </>
  );
}
