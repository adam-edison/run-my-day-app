import Trash2 from 'lucide-react-native/icons/trash-2';
import { useState } from 'react';

import { EditorMenu } from '../../form/components/EditorMenu.component';
import { useMusicLibrary } from '../hooks/use-music-library.hook';
import { ClearLibraryDialog } from './ClearLibraryDialog.component';

export function ClearLibraryMenu() {
  const { state, clearLibrary } = useMusicLibrary();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { phase, summary } = state;
  const { trackCount } = summary;
  const clearItem = {
    label: 'Clear library',
    icon: Trash2,
    onPress: () => setIsDialogOpen(true),
  };

  return (
    <>
      {phase === 'ready' && trackCount > 0 && <EditorMenu items={[clearItem]} />}
      <ClearLibraryDialog
        trackCount={trackCount}
        isOpen={isDialogOpen}
        onClear={() => {
          setIsDialogOpen(false);
          clearLibrary();
        }}
        onClose={() => setIsDialogOpen(false)}
      />
    </>
  );
}
