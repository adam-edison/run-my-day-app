import type { CatalogTrack } from '@run-my-day/core/music-library';
import type { AddedSound, StartSound } from '@run-my-day/core/task';
import type { StepDraft } from '@run-my-day/core/task-editor';

import type { MoveActions } from '../form/row-controls.domain';
import type { ListedOwnSound } from '../own-sound/own-sound.domain';
import type { StepListProps } from './step.domain';

export interface StepSoundsScreenProps {
  stepKey: string;
  onBack: () => void;
}

export interface StepSoundsProps {
  step: StepDraft;
  ownSounds: ListedOwnSound[];
  stepActions: StepListProps['stepActions'];
  canEdit: boolean;
}

export type SoundFileState = 'none' | 'ready' | 'missing';

export interface ShownStartSound {
  key: string;
  sound: StartSound;
  name: string;
  fileState: SoundFileState;
}

export interface ShownSoundFiles {
  ownSounds: ListedOwnSound[];
  lookedUpIds: ReadonlySet<string>;
  files: ReadonlyMap<string, CatalogTrack>;
}

export type NewStartSound = StartSound extends infer Sound
  ? Sound extends AddedSound
    ? Omit<Sound, 'id'>
    : never
  : never;

export interface StartSoundRowProps {
  shown: ShownStartSound;
  index: number;
  announcementText: string;
  canEdit: boolean;
  onMove: MoveActions['moveEntry'];
  onPlay: (sound: StartSound) => void;
  onRemove: (id: string) => void;
}

export interface AddSoundSheetProps {
  isOpen: boolean;
  ownSounds: ListedOwnSound[];
  onAdd: (sound: NewStartSound) => void;
  onOpenTracks: () => void;
  onClose: () => void;
}

export interface SoundChoiceProps {
  name: string;
  sound: NewStartSound;
  isMissing?: boolean;
  onAdd: (sound: NewStartSound) => void;
}

export interface SoundTrackSheetProps {
  isOpen: boolean;
  onAdd: (sound: NewStartSound) => void;
  onClose: () => void;
}
