import {
  type DefaultSound,
  type DefaultSoundName,
  type DefaultSoundSettings,
  defaultSoundSettingsSchema,
} from './default-sound.domain';

export const defaultSounds: readonly DefaultSound[] = [
  { name: 'correct', label: 'Correct', address: '/sounds/correct.wav', milliseconds: 1160 },
  { name: 'toast', label: 'Toast', address: '/sounds/toast.wav', milliseconds: 610 },
  { name: 'success', label: 'Success', address: '/sounds/success.wav', milliseconds: 1140 },
  { name: 'phone', label: 'Phone', address: '/sounds/phone.wav', milliseconds: 350 },
  { name: 'wineGlass', label: 'Wine glass', address: '/sounds/wine-glass.wav', milliseconds: 940 },
  { name: 'gameChime', label: 'Game chime', address: '/sounds/game-chime.wav', milliseconds: 2000 },
  { name: 'chime', label: 'Chime', address: '/sounds/chime.wav', milliseconds: 1287 },
  {
    name: 'swiftGesture',
    label: 'Swift gesture',
    address: '/sounds/swift-gesture.wav',
    milliseconds: 840,
  },
  { name: 'emergence', label: 'Emergence', address: '/sounds/emergence.wav', milliseconds: 3061 },
  { name: 'magic', label: 'Magic', address: '/sounds/magic.wav', milliseconds: 4181 },
];

export function toDefaultSoundSettings(
  saved: { sound: unknown; volume: unknown } | undefined
): DefaultSoundSettings {
  return defaultSoundSettingsSchema.parse({ sound: saved?.sound, volume: saved?.volume });
}

export function findDefaultSound(name: DefaultSoundName): DefaultSound {
  const found = defaultSounds.find(sound => sound.name === name);

  if (found === undefined) {
    throw new Error(`The app has no default sound "${name}"`);
  }

  return found;
}
