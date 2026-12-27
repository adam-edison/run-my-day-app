import { useLayoutEffect, useState } from 'react';
import { Platform } from 'react-native';

import type { EscapeLayer } from '../layout.domain';

const openLayers: EscapeLayer[] = [];

export function useCloseRequest(isOpen: boolean, onEscape: () => void, isClosedByEscape = true) {
  const [layer] = useState<EscapeLayer>(() => ({ onEscape: null }));
  const isListening = isOpen && Platform.OS === 'web';

  useLayoutEffect(() => {
    layer.onEscape = isClosedByEscape ? onEscape : null;
  }, [layer, isClosedByEscape, onEscape]);

  useLayoutEffect(() => {
    if (!isListening) {
      return;
    }

    openLayers.push(layer);
    if (openLayers.length === 1) {
      globalThis.document.addEventListener('keydown', closeTopLayer, true);
    }

    return () => {
      const position = openLayers.indexOf(layer);
      openLayers.splice(position, 1);
      if (openLayers.length === 0) {
        globalThis.document.removeEventListener('keydown', closeTopLayer, true);
      }
    };
  }, [isListening, layer]);

  return Platform.OS === 'web' || !isClosedByEscape ? undefined : onEscape;
}

function closeTopLayer(event: KeyboardEvent) {
  const topLayer = openLayers.at(-1);

  if (event.key === 'Escape') {
    topLayer?.onEscape?.();
  }
}
