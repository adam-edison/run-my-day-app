import type { Express } from 'express';
import request from 'supertest';

import { readSessionCookie, sendSignUp } from '../authentication/authentication-app';

interface RoutineBody {
  name: string;
  entries: { task: { title: string } }[];
}

export async function signUpRoutineUser(app: Express, address: string) {
  const session = await sendSignUp({ app, headers: { 'X-Forwarded-For': address } });
  const cookie = readSessionCookie(session);
  return request.agent(app).set({ 'X-CSRF-Token': 'orpc', Cookie: cookie });
}

export function toEntryTitles(routine: RoutineBody): string[] {
  return routine.entries.map(entry => entry.task.title);
}

export function toRoutineTaskTitles(routines: RoutineBody[]) {
  return routines.map(routine => ({ name: routine.name, tasks: toEntryTitles(routine) }));
}
