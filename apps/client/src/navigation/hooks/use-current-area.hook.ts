import { usePathname } from 'expo-router';

import { type NavigationArea, navigationAreas } from '../navigation.domain';

export function useCurrentArea(): NavigationArea | null {
  const pathname = usePathname();
  const area = navigationAreas.find(candidate => isInArea(candidate, pathname));
  return area ?? null;
}

function isInArea(area: NavigationArea, pathname: string): boolean {
  return area.pages.some(page => pathname === page.path || pathname.startsWith(`${page.path}/`));
}
