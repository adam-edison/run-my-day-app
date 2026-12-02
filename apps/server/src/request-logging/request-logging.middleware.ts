import type { Express, Request, Response } from 'express';
import type { Logger } from 'pino';
import { pinoHttp } from 'pino-http';

interface LoggedRequest {
  id: string;
  method: string;
  url: string;
}

interface UserIdProperty {
  userId?: string;
}

export class RequestLoggingMiddleware {
  private readonly logger: Logger;

  constructor({ logger }: { logger: Logger }) {
    this.logger = logger;
  }

  register(app: Express): void {
    // eslint-disable-next-line id-denylist -- pino-http's option keys are req and res
    const customAttributeKeys = { req: 'request', res: 'response' };
    const serializers = { request: toLoggedRequest };
    const options = {
      logger: this.logger,
      genReqId: readRequestId,
      customProps: readUserIdProperty,
      customAttributeKeys,
      serializers,
    };

    app.use(pinoHttp<Request, Response>(options));
  }
}

function readRequestId(request: Request): string {
  return request.scope.cradle.requestId;
}

function readUserIdProperty(request: Request): UserIdProperty {
  const { scope } = request;

  if (!scope.hasRegistration('signedInUser')) {
    return {};
  }

  return { userId: scope.cradle.signedInUser.id };
}

function toLoggedRequest({ id, method, url }: LoggedRequest): LoggedRequest {
  const [urlWithoutQuery = ''] = url.split('?');
  return { id, method, url: urlWithoutQuery };
}
