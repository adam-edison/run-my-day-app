import type { OwnSound } from '@run-my-day/core/own-sound';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { SOUND_NOT_SAVED, toRenameProblemText } from '../own-sound.messages';
import type { RenameSoundDialogProps } from '../own-sound-page.domain';

export function useRenameSound() {
  const { ownSoundApi } = useAppClients();
  const [renamed, setRenamed] = useState<Pick<OwnSound, 'id' | 'name'> | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const dialogProps: RenameSoundDialogProps = {
    isOpen: renamed !== null,
    name: renamed?.name ?? '',
    problem,
    onChangeName: name => {
      setProblem(null);
      setRenamed(current => current && { ...current, name });
    },
    async onSave(): Promise<void> {
      if (renamed === null) {
        return;
      }

      const { signal } = new AbortController();
      const result = await ownSoundApi.renameOwnSound(renamed, signal).catch(() => null);

      if (result?.type === 'saved') {
        setRenamed(null);
        return;
      }

      const text = result === null ? SOUND_NOT_SAVED : toRenameProblemText(result.rejection);
      setProblem(text);
    },
    onClose: () => setRenamed(null),
  };

  return {
    dialogProps,
    open: ({ id, name }: OwnSound): void => {
      setProblem(null);
      setRenamed({ id, name });
    },
  };
}
