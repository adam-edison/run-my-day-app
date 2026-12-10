import type { AppConfig } from '../../src/app-config.domain';
import { toAppConfig } from '../../src/app.config';

export const TEST_CONFIG: AppConfig = {
  ...toAppConfig({ PORT: 3100, LOG_FORMAT: 'json', LOG_LEVEL: 'info' }),
  port: 0,
};
