import { Button } from '../../form/components/Button.component';
import { Dialog } from '../../layout/components/Dialog.component';
import type { OrderQuestionProps } from '../task-view.domain';

export function OrderQuestion({
  isOpen,
  onUseLastOrder,
  onUseScreenOrder,
  onCancel,
}: OrderQuestionProps) {
  return (
    <Dialog title="Use your last manual order?" isOpen={isOpen} onClose={onCancel}>
      <Button title="Use last order" onPress={onUseLastOrder} />
      <Button title="Use this order" onPress={onUseScreenOrder} />
      <Button title="Cancel" onPress={onCancel} />
    </Dialog>
  );
}
