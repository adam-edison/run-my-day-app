import type { PropsWithChildren, ReactNode } from 'react';

export interface ScreenHeaderActions {
  start: ReactNode;
  end: ReactNode;
}

export interface ScreenSlots {
  setFooter: (footer: ReactNode) => void;
  setHeaderActions: (actions: ScreenHeaderActions | null) => void;
  setCount: (count: number | null) => void;
}

export type ScreenLayoutProps = PropsWithChildren<{ title: string; isAreaPage?: boolean }>;

export interface ScreenHeaderProps {
  title: string;
  isAreaPage: boolean;
  count: number | null;
  actions: ScreenHeaderActions | null;
}
