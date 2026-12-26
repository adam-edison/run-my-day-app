import { describe, expect, it } from 'vitest';

import { toGoogleCalendarTestConfig } from '../_fixtures/server-config';

describe('Calendar push address setting', () => {
  it('turns push off when the setting is empty', () => {
    const config = toGoogleCalendarTestConfig({ CALENDAR_PUSH_ADDRESS: '' });

    expect(config.notificationsAddress).toBeNull();
  });

  it('gives Google the webhook path at the public address', () => {
    const config = toGoogleCalendarTestConfig({
      CALENDAR_PUSH_ADDRESS: 'https://my-machine.my-tailnet.ts.net:8443',
    });

    expect(config.notificationsAddress).toBe(
      'https://my-machine.my-tailnet.ts.net:8443/api/calendar/google/notifications'
    );
  });

  it('refuses to start with an address without HTTPS', () => {
    expect(() =>
      toGoogleCalendarTestConfig({ CALENDAR_PUSH_ADDRESS: 'http://my-machine.example.com' })
    ).toThrow('CALENDAR_PUSH_ADDRESS must start with https://, because Google requires it.');
  });
});
