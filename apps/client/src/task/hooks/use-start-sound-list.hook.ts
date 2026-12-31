import { moveKeyedDraft } from '@run-my-day/core/editor';
import type { StartSound } from '@run-my-day/core/task';
import type { StepDraft } from '@run-my-day/core/task-editor';

import { useAppClients } from '../../app.context';
import type { StepListProps } from '../step.domain';
import type { NewStartSound } from '../step-sounds.domain';

export function useStartSoundList(
  { key }: Pick<StepDraft, 'key'>,
  shownIds: string[],
  { changeStepStartSounds, startDrag, stopDrag }: StepListProps['stepActions']
) {
  const { ids } = useAppClients();

  return {
    moveSound(id: string, toIndex: number): void {
      changeStepStartSounds(key, sounds => toMovedSounds(sounds, id, shownIds[toIndex]));
    },
    startDrag,
    endDrag(id: string, toIndex: number): void {
      stopDrag();
      changeStepStartSounds(key, sounds => toMovedSounds(sounds, id, shownIds[toIndex]));
    },
    addSound(sound: NewStartSound): void {
      const added = { ...sound, id: ids.createId() };
      changeStepStartSounds(key, sounds => [...sounds, added]);
    },
    addAnnouncement(): void {
      changeStepStartSounds(key, sounds => [...sounds, { id: key, type: 'announcement' }]);
    },
    removeSound(id: string): void {
      changeStepStartSounds(key, sounds => sounds.filter(sound => sound.id !== id));
    },
  };
}

function toMovedSounds(
  sounds: StartSound[],
  id: string,
  placeId: string | undefined
): StartSound[] {
  const toIndex = sounds.findIndex(sound => sound.id === placeId);
  const keyed = sounds.map(sound => ({ key: sound.id, sound }));
  return moveKeyedDraft(keyed, id, toIndex).map(({ sound }) => sound);
}
