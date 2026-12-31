import { Button } from '../../form/components/Button.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import type { ClearLibraryDialogProps } from '../music-library.domain';
import { toClearLibraryText } from '../music-library.messages';

export function ClearLibraryDialog({
  trackCount,
  isOpen,
  onClear,
  onClose,
}: ClearLibraryDialogProps) {
  return (
    <Dialog title="Clear your library?" isOpen={isOpen} onClose={onClose}>
      <ThemedText>{toClearLibraryText(trackCount)}</ThemedText>
      <Button title="Clear" variant="destructive" onPress={onClear} />
      <Button title="Cancel" onPress={onClose} />
    </Dialog>
  );
}
