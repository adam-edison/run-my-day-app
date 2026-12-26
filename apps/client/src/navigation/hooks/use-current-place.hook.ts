import { usePathname } from 'expo-router';

import { type CurrentPlace, type NavigationArea, navigationAreas } from '../navigation.domain';

export function useCurrentPlace(): CurrentPlace {
  const pathname = usePathname();
  const area = navigationAreas.find(candidate => isInArea(candidate, pathname)) ?? null;
  const page = area?.pages.find(candidate => candidate.path === pathname) ?? null;
  return { area, page };
}

function isInArea(area: NavigationArea, pathname: string): boolean {
  const paths = [...area.pages.map(page => page.path), ...(area.innerPaths ?? [])];
  return paths.some(path => pathname === path || pathname.startsWith(`${path}/`));
}
