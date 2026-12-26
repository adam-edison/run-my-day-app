import { vi } from 'vitest';

export function stubBrowserMedia() {
  const handlers = new Map<string, () => void>();
  const session = {
    metadata: null as { title: string; artist: string } | null,
    playbackState: 'none',
    setActionHandler: (action: string, handler: (() => void) | null) => {
      if (handler === null) {
        handlers.delete(action);
      } else {
        handlers.set(action, handler);
      }
    },
    setPositionState: vi.fn(),
  };
  const sound = {
    loop: false,
    play: vi.fn<() => Promise<void>>().mockResolvedValue(),
    pause: vi.fn(),
  };
  const page = new EventTarget();
  const createSound = vi.fn();
  vi.stubGlobal('navigator', { mediaSession: session });
  vi.stubGlobal('document', page);
  vi.stubGlobal(
    'Audio',
    class {
      constructor(address: string) {
        createSound(address);
        return sound;
      }
    }
  );
  vi.stubGlobal(
    'MediaMetadata',
    class {
      constructor(metadata: object) {
        Object.assign(this, metadata);
      }
    }
  );
  return { handlers, session, sound, page, createSound };
}
