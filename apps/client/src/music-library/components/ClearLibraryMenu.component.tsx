import Trash2 from 'lucide-react-native/icons/trash-2';
import { useState } from 'react';

import { EditorMenu } from '../../form/components/EditorMenu.component';
import { useLibraryClearing } from '../hooks/use-library-clearing.hook';
import { ClearLibraryDialog } from './ClearLibraryDialog.component';

export function ClearLibraryMenu() {
  const { isReady, trackCount, clearLibrary } = useLibraryClearing();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const clearItem = {
    label: 'Clear library',
    icon: Trash2,
    onPress: () => setIsDialogOpen(true),
  };

  return (
    <>
      {isReady && trackCount > 0 && <EditorMenu items={[clearItem]} />}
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
