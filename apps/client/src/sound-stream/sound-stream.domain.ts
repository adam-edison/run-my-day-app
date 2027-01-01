export interface SoundStreamInterface {
  readonly isOpen: boolean;
  open(): AudioContext;
}
