import X from 'lucide-react-native/icons/x';

import { FieldIconButton } from '../../form/components/FieldIconButton.component';
import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import type { DueClearButtonProps } from '../due.domain';

export function DueClearButton({ label, canEdit, fieldRef, onClear }: DueClearButtonProps) {
  const isPhone = useScreenSizeName() === 'phone';

  return (
    <FieldIconButton
      label={label}
      icon={X}
      isDisabled={!canEdit}
      onPress={() => {
        onClear();
        if (!isPhone) {
          fieldRef.current?.focus();
        }
      }}
    />
  );
}
