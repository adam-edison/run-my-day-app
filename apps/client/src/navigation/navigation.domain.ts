import Calendar from 'lucide-react-native/icons/calendar';
import CalendarClock from 'lucide-react-native/icons/calendar-clock';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import ChartLine from 'lucide-react-native/icons/chart-line';
import House from 'lucide-react-native/icons/house';
import History from 'lucide-react-native/icons/history';
import LibraryBig from 'lucide-react-native/icons/library';
import ListMusic from 'lucide-react-native/icons/list-music';
import Music from 'lucide-react-native/icons/music';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import SquareCheck from 'lucide-react-native/icons/square-check';
import Volume2 from 'lucide-react-native/icons/volume-2';
import type { AreaName, PageArea } from '@run-my-day/core/area-pages';
import type { Href } from 'expo-router';
import type { ComponentType, PropsWithChildren, ReactNode } from 'react';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';

import type { IconProps } from '../form/form.domain';
import type {
  ScreenHeaderActions,
  ScreenSaveStatus,
  ScreenTitleNote,
} from '../layout/screen.domain';
import type { NavigationPage } from './navigation-page.domain';

export interface NavigationArea {
  name: AreaName;
  icon: ComponentType<IconProps>;
  pages: [NavigationPage, ...NavigationPage[]];
  innerPaths?: string[];
}

export interface CurrentPlace {
  area: NavigationArea | null;
  page: NavigationPage | null;
}

export const navigationAreas: NavigationArea[] = [
  {
    name: 'Home',
    icon: House,
    pages: [{ name: 'Home', path: '/', icon: House }],
    innerPaths: ['/day'],
  },
  {
    name: 'Plan',
    icon: Calendar,
    pages: [
      { name: 'Schedule', path: '/schedule', icon: CalendarDays },
      { name: 'Routines', path: '/routines', icon: RefreshCw },
      { name: 'Blocks', path: '/blocks', icon: CalendarClock },
      { name: 'Tasks', path: '/tasks', icon: SquareCheck },
    ],
  },
  {
    name: 'Progress',
    icon: ChartLine,
    pages: [{ name: 'History', path: '/history', icon: History }],
  },
  {
    name: 'Music',
    icon: Music,
    pages: [
      { name: 'Library', path: '/library', icon: LibraryBig },
      { name: 'Playlists', path: '/playlists', icon: ListMusic },
      { name: 'Sounds', path: '/sounds', icon: Volume2 },
    ],
  },
];

export type AppNavigationProps = PropsWithChildren<{ isShown: boolean; isExpired?: boolean }>;

export type ScreenLayoutProps = PropsWithChildren<{
  title: string;
  isWide?: boolean;
  breadcrumbs?: ReactNode;
  hasList?: boolean;
  hidesRunBar?: boolean;
  hidesBottomBar?: boolean;
  isOnPageColor?: boolean;
}>;

export type ScreenPageProps = PropsWithChildren<{
  hasList: boolean;
  isWide: boolean;
  isOnPageColor: boolean;
}>;

export interface ScreenTitlesProps {
  title: string;
  titleNote: ScreenTitleNote | null;
  breadcrumbs: ReactNode;
}

export type HomeTitleProps = Pick<ScreenTitlesProps, 'title' | 'titleNote'>;

export interface AreaTitleProps extends HomeTitleProps {
  area: NavigationArea;
  page: NavigationPage;
}

export interface ScreenHeaderProps extends ScreenTitlesProps {
  saveStatus: ScreenSaveStatus | null;
  actions: ScreenHeaderActions | null;
  hasLine: boolean;
}

export type HeaderSaveStatusProps = ScreenSaveStatus;

export interface AreaLinksProps {
  shownArea: PageArea;
  onPressArea: (area: AreaName) => void;
}

export interface AreaLinkProps {
  area: NavigationArea;
  isCurrent: boolean;
  layout: 'inline' | 'stacked';
  onPress: () => void;
}

export interface AreaTabsProps {
  area: NavigationArea;
  currentPage: NavigationPage;
}

type LeaveEvent =
  { type: 'leaveRequested' } | { type: 'leaveCanceled' } | { type: 'changesDiscarded' };

export interface BlockedLeaveInput {
  isLeaveBlocked: boolean;
  hasError: boolean;
  isDone: boolean;
  onDone: () => void;
  send: (event: LeaveEvent) => void;
}

export interface RowLinkProps extends PropsWithChildren {
  pathname: '/routines/[id]' | '/blocks/[id]' | '/tasks/[id]' | '/playlists/[id]';
  id: string;
  label: string;
  isDisabled: boolean;
  style: StyleProp<ViewStyle>;
  onHold?: () => void;
}

export type ItemRowProps = PropsWithChildren<
  Pick<RowLinkProps, 'pathname' | 'id' | 'label'> & {
    name: string;
    text: string;
    textStyle?: StyleProp<TextStyle>;
    badge?: ReactNode;
    isStriped?: boolean;
    isHighlighted?: boolean;
    style: StyleProp<ViewStyle>;
  }
>;

export interface ArchivedItemsLinkProps {
  href: '/playlists/archived' | '/blocks/archived';
  name: string;
  count: number;
  isStriped: boolean;
}

export interface SettingsLinkProps {
  index: number;
  href: Href;
  icon: ComponentType<IconProps>;
  name: string;
  value: string;
  hasProblem?: boolean;
}

export type SettingsGroupProps = Pick<SettingsLinkProps, 'index'>;

export interface BackButtonProps {
  fallback?: Href;
  onBack?: () => void;
  end?: ReactNode;
}

export interface CrumbRoot {
  name: string;
  path: '/routines' | '/blocks' | '/tasks' | '/playlists';
}

export interface Crumb {
  key: string;
  name: string;
  href: Href;
}

export interface BreadcrumbsProps {
  root: CrumbRoot;
  trail: string[];
}

export interface CrumbLinkProps {
  crumb: Crumb;
  isRoot: boolean;
}

export interface NavigationScreens {
  index?: number;
  routes: readonly {
    name: string;
    params?: { id?: unknown };
    state?: NavigationScreens;
  }[];
}

export interface PreviousScreen {
  name: string;
  id: string | null;
}

export interface BackLabelInput {
  fallback: string;
  names: ReadonlyMap<string, string>;
}

export const holdableStyle = { userSelect: 'none', WebkitTouchCallout: 'none' } as ViewStyle;
