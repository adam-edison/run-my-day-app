import Redo2 from 'lucide-react-native/icons/redo-2';
import Undo2 from 'lucide-react-native/icons/undo-2';

import type { UndoControls } from '../editor.domain';
import { IconButton } from './IconButton.component';

export function BarUndoRedo({ canUndo, canRedo, onUndo, onRedo }: UndoControls) {
  return (
    <>
      <IconButton label="Undo" icon={Undo2} isInBar disabled={!canUndo} onPress={onUndo} />
      <IconButton label="Redo" icon={Redo2} isInBar disabled={!canRedo} onPress={onRedo} />
    </>
  );
}
