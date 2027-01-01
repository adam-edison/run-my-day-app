import type { AreaMemory, OpenPage } from '@run-my-day/core/area-pages';
import type { Stack, useNavigationContainerRef } from 'expo-router';
import type { ComponentProps, RefObject } from 'react';

import type { LeaveGuard } from './leave-guards.domain';

export type PageContainer = ReturnType<typeof useNavigationContainerRef>;

export interface AreaSwitchInput {
  container: PageContainer;
  latestMemory: RefObject<AreaMemory>;
  findLeaveGuards: (pages: readonly OpenPage[]) => LeaveGuard[];
}

type PageStackRouter = NonNullable<ComponentProps<typeof Stack>['UNSTABLE_router']>;

export type PageRouter = Parameters<PageStackRouter>[0];

export interface ShowPagesAction {
  type: 'SHOW_PAGES';
  target: string;
  payload: { pages: readonly OpenPage[]; isNewVisit: boolean };
}
