import type { MenuFieldProps } from '../layout.domain';
import { DetailRow } from './DetailRow.component';

export function MenuField({
  label,
  valueLabel,
  leading,
  isEmpty,
  isFirst,
  canChoose,
  isSlidingIn = false,
  isOpen,
  onOpen,
  children,
}: MenuFieldProps) {
  return (
    <>
      <DetailRow
        label={label}
        value={valueLabel}
        icon={leading}
        arrow="menu"
        isEmpty={isEmpty}
        isFirst={isFirst}
        isSlidingIn={isSlidingIn}
        isMenuOpen={isOpen}
        canPress={canChoose}
        onPress={onOpen}
      />
      {children}
    </>
  );
}
