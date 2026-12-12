import Redo2 from 'lucide-react-native/icons/redo-2';
import Undo2 from 'lucide-react-native/icons/undo-2';

import { LabeledIconButton } from '../../form/components/LabeledIconButton.component';
import type { UndoControls } from '../task.domain';

export function UndoRedoButtons({ canUndo, canRedo, onUndo, onRedo }: UndoControls) {
  return (
    <>
      <LabeledIconButton
        label="Undo"
        shortLabel="Undo"
        icon={Undo2}
        disabled={!canUndo}
        onPress={onUndo}
      />
      <LabeledIconButton
        label="Redo"
        shortLabel="Redo"
        icon={Redo2}
        disabled={!canRedo}
        onPress={onRedo}
      />
    </>
  );
}
