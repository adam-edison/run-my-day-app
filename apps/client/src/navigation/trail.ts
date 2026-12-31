import type { Crumb, CrumbRoot } from './navigation.domain';

export const routinesRoot: CrumbRoot = { name: 'Routines', path: '/routines' };

export const blocksRoot: CrumbRoot = { name: 'Plan › Blocks', path: '/blocks' };

export const tasksRoot: CrumbRoot = { name: 'Tasks', path: '/tasks' };

export const playlistsRoot: CrumbRoot = { name: 'Music › Playlists', path: '/playlists' };

export function readTrail(param: string | string[] | undefined): string[] {
  const text = Array.isArray(param) ? param[0] : param;
  return (text ?? '').split(',').filter(id => id !== '');
}

export function toTrailParams(trail: string[]): { trail?: string } {
  return trail.length === 0 ? {} : { trail: trail.join(',') };
}

export function toCrumbs(
  root: CrumbRoot,
  trail: string[],
  names: ReadonlyMap<string, string>
): Crumb[] {
  const routineCrumbs = trail.flatMap((id, index): Crumb[] => {
    const name = names.get(id);

    if (name === undefined) {
      return [];
    }

    const ancestors = trail.slice(0, index);
    const params = { id, ...toTrailParams(ancestors) };
    return [{ key: id, name, href: { pathname: '/routines/[id]', params } }];
  });

  return [{ key: root.path, name: root.name, href: root.path }, ...routineCrumbs];
}
