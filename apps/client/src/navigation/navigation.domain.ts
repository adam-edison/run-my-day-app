import Calendar from 'lucide-react-native/icons/calendar';
import SquareCheck from 'lucide-react-native/icons/square-check';
import type { ComponentType, PropsWithChildren } from 'react';

import type { IconProps } from '../form/form.domain';

type NavigationPath = '/tasks';

interface NavigationPage {
  name: string;
  path: NavigationPath;
  icon: ComponentType<IconProps>;
}

export interface NavigationArea {
  name: string;
  path: NavigationPath;
  icon: ComponentType<IconProps>;
  pages: NavigationPage[];
}

export const navigationAreas: NavigationArea[] = [
  {
    name: 'Plan',
    path: '/tasks',
    icon: Calendar,
    pages: [{ name: 'Tasks', path: '/tasks', icon: SquareCheck }],
  },
];

export type AppNavigationProps = PropsWithChildren<{ isShown: boolean }>;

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
  currentPage: string;
  count: number | null;
}
