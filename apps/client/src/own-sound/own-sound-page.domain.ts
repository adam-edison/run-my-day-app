import type { ListedOwnSound } from './own-sound.domain';

export interface OwnSoundActions {
  playSound: (id: string) => void;
  chooseFile: (id: string) => void;
  openRename: (ownSound: ListedOwnSound) => void;
  openRemove: (ownSound: ListedOwnSound) => void;
}

export interface OwnSoundRowProps {
  ownSound: ListedOwnSound;
  index: number;
  actions: OwnSoundActions;
}

export interface SoundNameProps {
  name: string;
  note?: string;
  isMissing: boolean;
}

export interface RenameSoundDialogProps {
  isOpen: boolean;
  name: string;
  problem: string | null;
  onChangeName: (name: string) => void;
  onSave: () => Promise<void>;
  onClose: () => void;
}

export interface RemoveSoundDialogProps {
  isOpen: boolean;
  title: string;
  detail: string | undefined;
  problem: string | null;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

export interface RemovedSound {
  ownSound: ListedOwnSound;
  stepCount: number;
}
