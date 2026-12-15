import Calendar from 'lucide-react-native/icons/calendar';
import ChartLine from 'lucide-react-native/icons/chart-line';
import History from 'lucide-react-native/icons/history';
import SquareCheck from 'lucide-react-native/icons/square-check';
import type { ComponentType, PropsWithChildren } from 'react';

import type { IconProps } from '../form/form.domain';
import type { ScreenHeaderActions } from '../layout/layout.domain';

interface NavigationPage {
  name: string;
  path: '/tasks' | '/history';
  icon: ComponentType<IconProps>;
}

export interface NavigationArea {
  name: string;
  icon: ComponentType<IconProps>;
  pages: [NavigationPage, ...NavigationPage[]];
}

export interface CurrentPlace {
  area: NavigationArea | null;
  page: NavigationPage | null;
}

export const navigationAreas: NavigationArea[] = [
  {
    name: 'Plan',
    icon: Calendar,
    pages: [{ name: 'Tasks', path: '/tasks', icon: SquareCheck }],
  },
  {
    name: 'Progress',
    icon: ChartLine,
    pages: [{ name: 'History', path: '/history', icon: History }],
  },
];

export type AppNavigationProps = PropsWithChildren<{ isShown: boolean; isExpired?: boolean }>;

export type ScreenLayoutProps = PropsWithChildren<{ title: string; isWide?: boolean }>;

export interface ScreenHeaderProps {
  title: string;
  count: number | null;
  actions: ScreenHeaderActions | null;
}

export interface AreaLinksProps {
  currentArea: NavigationArea | null;
}

export interface AreaLinkProps {
  area: NavigationArea;
  isCurrent: boolean;
  layout: 'inline' | 'stacked';
}

export interface AreaTabsProps {
  area: NavigationArea;
  currentPage: NavigationPage;
  count: number | null;
  isStretched: boolean;
}
