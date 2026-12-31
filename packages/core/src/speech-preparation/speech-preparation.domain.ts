export interface VoiceDownload {
  loadedBytes: number;
  totalBytes: number;
}

export interface SpokenAudio {
  samples: Float32Array;
  samplesPerSecond: number;
}

export interface SpeechFile {
  bytes: ArrayBuffer;
  milliseconds: number;
}

export interface SavedSpeech {
  milliseconds: number;
  byteCount: number;
}

export interface VoiceInterface {
  readonly fullBytes: number;
  isOnDevice(): Promise<boolean>;
  readSavedBytes(): Promise<number>;
  open(onProgress: (download: VoiceDownload) => void): Promise<void>;
  speak(text: string): Promise<SpokenAudio>;
  close(): void;
}

export interface SpeechStoreInterface {
  readSavedSpeech(): Promise<Map<string, SavedSpeech>>;
  save(text: string, file: SpeechFile): Promise<void>;
  remove(texts: string[]): Promise<void>;
}

export interface SpeechPorts {
  voice: VoiceInterface;
  speechStore: SpeechStoreInterface;
}

interface SpeechPreparationInput {
  spaceLimit: number;
}

interface MadeSpeech {
  text: string;
  file: SpeechFile;
}

export interface SpeechRoom {
  hasRoom: boolean;
  textsToRemove: string[];
}

export interface SaveRequestInput extends MadeSpeech {
  textsToRemove: string[];
}

export interface SpeechPreparationContext extends SpeechPreparationInput {
  texts: string[] | null;
  lengths: ReadonlyMap<string, number>;
  sizes: ReadonlyMap<string, number>;
  refusedTexts: ReadonlySet<string>;
  made: SaveRequestInput | null;
  download: VoiceDownload | null;
  voiceBytes: number;
  fullVoiceBytes: number;
}

export type SpeechRequestEvent =
  | {
      type: 'checked';
      saved: Map<string, SavedSpeech>;
      isVoiceOnDevice: boolean;
      voiceBytes: number;
    }
  | { type: 'downloaded'; download: VoiceDownload }
  | { type: 'voiceOpened'; voiceBytes: number }
  | { type: 'voiceFailed' }
  | ({ type: 'spoken' } & MadeSpeech)
  | { type: 'saved' }
  | { type: 'speechRefused'; text: string };

type SpeechPreparationEvent =
  | { type: 'opened' }
  | { type: 'closed' }
  | { type: 'retried' }
  | { type: 'textsChanged'; texts: string[] }
  | { type: 'spaceLimitChanged'; spaceLimit: number }
  | SpeechRequestEvent;

export interface SpeechPreparationMachineTypes {
  context: SpeechPreparationContext;
  events: SpeechPreparationEvent;
  input: SpeechPreparationInput;
}

export interface SpeechPreparationPieceInput {
  context: SpeechPreparationContext;
  event: SpeechPreparationEvent;
}

export interface SpeechPreparationState {
  voice: 'checking' | 'downloading' | 'failed' | 'startFailed' | 'ready';
  download: VoiceDownload | null;
  preparedCount: number;
  textCount: number;
  isPrepared: boolean;
  isSpaceFull: boolean;
  voiceBytes: number;
  usedBytes: number;
  lengths: ReadonlyMap<string, number>;
}
