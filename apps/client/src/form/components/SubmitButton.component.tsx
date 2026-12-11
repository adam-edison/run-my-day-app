import type { SubmitButtonProps } from '../form.domain';
import { Button } from './Button.component';

export function SubmitButton({ title, busyTitle, isBusy, disabled, onPress }: SubmitButtonProps) {
  const shownTitle = isBusy ? busyTitle : title;
  const isDisabled = isBusy || disabled;

  return <Button title={shownTitle} disabled={isDisabled} aria-busy={isBusy} onPress={onPress} />;
}
