import { type OutlineLine, type OutlinePlace } from '@run-my-day/core/routine';
import { type Href } from 'expo-router';

import type { EditorMenuItem } from '../form/editor.domain';
import { readTrail, toTrailParams } from '../navigation/trail';

export type OutlineStatus =
  { phase: 'loading' } | { phase: 'failed' } | { phase: 'ready'; lines: OutlineLine[] };

export interface OutlineMenu {
  isOpen: boolean;
  menuItem: EditorMenuItem;
  close: () => void;
}

export interface EditorOutlineProps {
  isOpen: boolean;
  isSaving: boolean;
  onClose: () => void;
}

export interface OutlineSheetProps {
  isOpen: boolean;
  status: OutlineStatus;
  onClose: () => void;
  onRetry: () => void;
  onPressLine: (line: OutlineLine) => void;
}

export interface OutlineRowProps {
  line: OutlineLine;
  onPress: (line: OutlineLine) => void;
}

export interface OutlineKindIconProps {
  kind: OutlineLine['kind'];
  isHere: boolean;
}

export interface OutlineLocation {
  place: OutlinePlace;
  trail: string[];
  rootId: string;
  stepId: string | null;
}

export function toOutlineLocation(
  pathname: string,
  params: { id?: string | string[]; trail?: string | string[]; step?: string | string[] }
): OutlineLocation | null {
  const id = readParam(params.id);
  if (id === null) {
    return null;
  }
  const trail = readTrail(params.trail);
  const stepId = readParam(params.step);
  if (pathname.startsWith('/routines/')) {
    return { place: { kind: 'routine', id }, trail, rootId: trail[0] ?? id, stepId: null };
  }
  if (pathname.startsWith('/tasks/')) {
    return { place: { kind: 'task', id }, trail, rootId: trail[0] ?? id, stepId };
  }
  return null;
}

export type OutlineAction =
  { type: 'none' } | { type: 'setStep'; step: string } | { type: 'push'; href: Href };

export function toOutlineAction(
  line: OutlineLine,
  location: OutlineLocation | null
): OutlineAction {
  const isInTask = location?.place.kind === 'task' && location.place.id === line.taskId;
  if (line.isHere || (line.kind === 'group' && isInTask)) {
    return { type: 'none' };
  }
  return line.kind === 'step' && isInTask
    ? { type: 'setStep', step: line.id }
    : { type: 'push', href: toLineAddress(line) };
}

function toLineAddress({ kind, id, taskId, trail }: OutlineLine): Href {
  const trailParams = toTrailParams(trail);

  if (kind === 'routine') {
    return { pathname: '/routines/[id]', params: { id, ...trailParams } };
  }

  if (kind === 'view') {
    return { pathname: '/tasks', params: { view: id } };
  }

  const stepParams = kind === 'step' ? { step: id } : {};
  return { pathname: '/tasks/[id]', params: { id: taskId, ...trailParams, ...stepParams } };
}

function readParam(value: string | string[] | undefined): string | null {
  const text = Array.isArray(value) ? value[0] : value;
  return text === undefined || text === '' ? null : text;
}
