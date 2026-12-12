import type { ReactNode } from 'react';

export interface ScreenHeaderActions {
  start: ReactNode;
  end: ReactNode;
}

export interface ScreenSlots {
  setFooter: (footer: ReactNode) => void;
  setHeaderActions: (actions: ScreenHeaderActions | null) => void;
  setCount: (count: number | null) => void;
}
