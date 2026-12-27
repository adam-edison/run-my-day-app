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
    src: '',
    loop: false,
    play: vi.fn<() => Promise<void>>().mockResolvedValue(),
    pause: vi.fn(),
    load: vi.fn(),
    removeAttribute: (name: 'src') => {
      sound[name] = '';
    },
  };
  const page = new EventTarget();
  vi.stubGlobal('navigator', { mediaSession: session });
  vi.stubGlobal('document', page);
  vi.stubGlobal(
    'Audio',
    class {
      constructor(address: string) {
        return Object.assign(sound, { src: address });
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
  return { handlers, session, sound, page };
}
