import type { Crumb, CrumbRoot, ShownCrumbs } from './navigation.domain';

const MOST_CRUMBS_SHOWN = 3;

export const routinesRoot: CrumbRoot = { name: 'Routines', path: '/routines' };

export const tasksRoot: CrumbRoot = { name: 'Tasks', path: '/tasks' };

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

export function toShownCrumbs(crumbs: Crumb[]): ShownCrumbs {
  const [first, ...rest] = crumbs;
  const last = rest.at(-1);

  if (crumbs.length <= MOST_CRUMBS_SHOWN || first === undefined || last === undefined) {
    return { start: crumbs, folded: [], end: [] };
  }

  return { start: [first], folded: rest.slice(0, -1), end: [last] };
}
