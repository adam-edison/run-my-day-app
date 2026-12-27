import {
  CALENDAR_RESULT_PARAMETER,
  type CalendarConnectionResult,
} from '@run-my-day/core/calendar';
import { asValue } from 'awilix';
import type { Express, NextFunction, Request, Response } from 'express';

import type {
  AuthenticationClientInterface,
  SignedInUser,
} from '../authentication/authentication.domain';
import { UnauthorizedError } from '../authentication/authentication.error';
import type { DatabaseClientInterface } from '../database/database.domain';
import { GOOGLE_CALENDAR_CALLBACK_PATH } from './calendar.domain';
import { parseCallbackQuery } from './calendar.request';

const CALENDAR_PAGE_ADDRESS = '/settings/calendar';

interface CalendarCallbackMiddlewareInput {
  authenticationClient: AuthenticationClientInterface;
  databaseClient: DatabaseClientInterface;
}

export class CalendarCallbackMiddleware {
  private readonly authenticationClient: AuthenticationClientInterface;
  private readonly databaseClient: DatabaseClientInterface;

  constructor({ authenticationClient, databaseClient }: CalendarCallbackMiddlewareInput) {
    this.authenticationClient = authenticationClient;
    this.databaseClient = databaseClient;
  }

  register(app: Express): void {
    app.get(GOOGLE_CALENDAR_CALLBACK_PATH, (request, response, next: NextFunction) => {
      this.finishConnection(request, response).catch(next);
    });
  }

  private async finishConnection(request: Request, response: Response): Promise<void> {
    try {
      const signedInUser = await this.authenticationClient.findSignedInUserOrThrow(request.headers);
      const result = await this.finishAsUser(request, signedInUser);
      const search = new URLSearchParams({ [CALENDAR_RESULT_PARAMETER]: result });
      response.redirect(`${CALENDAR_PAGE_ADDRESS}?${search.toString()}`);
    } catch (error) {
      if (!(error instanceof UnauthorizedError)) {
        throw error;
      }

      response.redirect(CALENDAR_PAGE_ADDRESS);
    }
  }

  private finishAsUser(
    request: Request,
    signedInUser: SignedInUser
  ): Promise<CalendarConnectionResult> {
    const query = parseCallbackQuery(request.query);
    return this.databaseClient.runAsUser({
      userId: signedInUser.id,
      run: databaseTransaction => {
        request.scope.register({
          signedInUser: asValue(signedInUser),
          databaseTransaction: asValue(databaseTransaction),
        });
        return request.scope.cradle.calendarService.finishConnection(query);
      },
    });
  }
}
