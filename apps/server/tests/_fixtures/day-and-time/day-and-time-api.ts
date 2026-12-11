import { asValue } from 'awilix';
import request from 'supertest';

import { SignedInAuthenticationClientFake } from '../../_fakes/authentication/authentication-client.fake';
import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { DayAndTimeRepositoryFake } from '../../_fakes/day-and-time/day-and-time-repository.fake';
import { createTestAppContainer } from '../test-app.container';

export function openDayAndTimeApi(userId: string, clockClient: ClockClientFake) {
  const { appContainer } = createTestAppContainer();
  appContainer.register({
    authenticationClient: asValue(new SignedInAuthenticationClientFake({ id: userId })),
    dayAndTimeRepository: asValue(new DayAndTimeRepositoryFake()),
    clockClient: asValue(clockClient),
  });
  const app = appContainer.cradle.appRouter.createApp();
  return request.agent(app).set('X-CSRF-Token', 'orpc');
}
