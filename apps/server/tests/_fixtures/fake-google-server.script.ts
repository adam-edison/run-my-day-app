import 'varlock/auto-load';

import { readAppConfig } from '../../src/app.config';
import { createAppContainer } from '../../src/app.container';
import { toFakeGoogleEndpoints } from '../_fakes/google/google-service.fake';

const config = readAppConfig();
const endpoints = toFakeGoogleEndpoints(process.env.FAKE_GOOGLE_ORIGIN ?? '');
const googleCalendar = { ...config.googleCalendar, endpoints };
const container = createAppContainer({ ...config, googleCalendar });
const { appRouter, databaseClient } = container.cradle;
await databaseClient.checkAppRole();
appRouter.createApp().listen(config.port);
