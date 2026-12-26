import { usePathname } from 'expo-router';

import { type CurrentPlace, type NavigationArea, navigationAreas } from '../navigation.domain';

export function useCurrentPlace(): CurrentPlace {
  const pathname = usePathname();
  const area = navigationAreas.find(candidate => isInArea(candidate, pathname)) ?? null;
  const page = area?.pages.find(candidate => candidate.path === pathname) ?? null;
  return { area, page, hasBottomBar: page !== null || area === null };
}

function isInArea(area: NavigationArea, pathname: string): boolean {
  return area.pages.some(page => pathname === page.path || pathname.startsWith(`${page.path}/`));
}
