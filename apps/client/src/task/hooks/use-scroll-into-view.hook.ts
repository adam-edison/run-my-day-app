import { useEffect, useRef } from 'react';
import type { ComponentRef } from 'react';
import type { View } from 'react-native';

export function useScrollIntoView(isActive: boolean) {
  const ref = useRef<ComponentRef<typeof View>>(null);

  useEffect(() => {
    if (!isActive) {
      return;
    }

    const element = ref.current as unknown as HTMLElement | null;
    const frame = requestAnimationFrame(() => element?.scrollIntoView?.({ block: 'center' }));
    return () => cancelAnimationFrame(frame);
  }, [isActive]);

  return ref;
}
