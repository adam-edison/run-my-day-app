import 'varlock/auto-load';

import { readAppConfig } from './app.config';
import { startServerMonitoring } from './monitoring/monitoring.container';

const config = readAppConfig();
startServerMonitoring(config);
