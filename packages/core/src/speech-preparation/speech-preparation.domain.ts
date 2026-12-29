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

export interface VoiceInterface {
  isOnDevice(): Promise<boolean>;
  open(onProgress: (download: VoiceDownload) => void): Promise<void>;
  speak(text: string): Promise<SpokenAudio>;
  close(): void;
}

export interface SpeechStoreInterface {
  readLengths(): Promise<Map<string, number>>;
  save(text: string, file: SpeechFile): Promise<void>;
  remove(texts: string[]): Promise<void>;
}

export interface SpeechPorts {
  voice: VoiceInterface;
  speechStore: SpeechStoreInterface;
}

export interface SpeechPreparationContext {
  texts: string[] | null;
  lengths: ReadonlyMap<string, number>;
  refusedTexts: ReadonlySet<string>;
  download: VoiceDownload | null;
}

export type SpeechRequestEvent =
  | { type: 'checked'; lengths: Map<string, number>; isVoiceOnDevice: boolean }
  | { type: 'downloaded'; download: VoiceDownload }
  | { type: 'voiceOpened' }
  | { type: 'voiceFailed' }
  | { type: 'spoken'; text: string; milliseconds: number }
  | { type: 'speechRefused'; text: string };

type SpeechPreparationEvent =
  | { type: 'opened' }
  | { type: 'closed' }
  | { type: 'retried' }
  | { type: 'textsChanged'; texts: string[] }
  | SpeechRequestEvent;

export interface SpeechPreparationMachineTypes {
  context: SpeechPreparationContext;
  events: SpeechPreparationEvent;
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
  isPreparing: boolean;
  lengths: ReadonlyMap<string, number>;
}
