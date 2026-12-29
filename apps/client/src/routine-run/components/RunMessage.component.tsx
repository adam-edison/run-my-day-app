import { ClosableToast } from '../../layout/components/ClosableToast.component';
import { useRunMessage } from '../hooks/use-routine-run.hook';
import { toRunMessageText } from '../routine-run.messages';

export function RunMessage() {
  const { message, onClose } = useRunMessage();

  return (
    <ClosableToast
      message={message === null ? null : toRunMessageText(message)}
      onClose={onClose}
    />
  );
}
