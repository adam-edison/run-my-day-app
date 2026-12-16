import { type RefObject, useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';

import { spacing } from '../../theme/theme.domain';
import type { ViewElement } from '../layout.domain';

export function useAnchorTop(anchorRef: RefObject<ViewElement | null>, isOpen: boolean) {
  const { width, height } = useWindowDimensions();
  const [top, setTop] = useState<number | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setTop(null);
      return;
    }

    anchorRef.current?.measureInWindow((...box: number[]) => {
      const [, y = 0, , anchorHeight = 0] = box;
      setTop(y + anchorHeight + spacing.sm);
    });
  }, [anchorRef, isOpen, width, height]);

  return top;
}
