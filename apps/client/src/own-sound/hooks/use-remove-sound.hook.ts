import { useState } from 'react';

import { useAppClients } from '../../app.context';
import type { ListedOwnSound } from '../own-sound.domain';
import { SOUND_NOT_REMOVED, toRemoveDetail, toRemoveTitle } from '../own-sound.messages';
import type { RemovedSound, RemoveSoundDialogProps } from '../own-sound-page.domain';

export function useRemoveSound() {
  const { ownSoundApi } = useAppClients();
  const [removed, setRemoved] = useState<RemovedSound | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const dialogProps: RemoveSoundDialogProps = {
    isOpen: removed !== null,
    title: toRemoveTitle(removed),
    detail: toRemoveDetail(removed),
    problem,
    async onConfirm(): Promise<void> {
      if (removed === null) {
        return;
      }

      const { signal } = new AbortController();

      try {
        await ownSoundApi.removeOwnSound(removed.ownSound.id, signal);
        setRemoved(null);
      } catch {
        setProblem(SOUND_NOT_REMOVED);
      }
    },
    onCancel: () => setRemoved(null),
  };

  return {
    dialogProps,
    async open(ownSound: ListedOwnSound): Promise<void> {
      const stepCount = await ownSoundApi.countSteps(ownSound.id);
      setProblem(null);
      setRemoved({ ownSound, stepCount });
    },
  };
}
