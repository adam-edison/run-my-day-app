import type { SubmitButtonProps } from '../button.domain';
import { Button } from './Button.component';

export function SubmitButton({
  title,
  busyTitle,
  variant = 'primary',
  isBusy,
  disabled,
  onPress,
}: SubmitButtonProps) {
  const shownTitle = isBusy ? busyTitle : title;
  const isDisabled = isBusy || disabled;
  return (
    <Button
      title={shownTitle}
      variant={variant}
      disabled={isDisabled}
      aria-busy={isBusy}
      onPress={onPress}
    />
  );
}
