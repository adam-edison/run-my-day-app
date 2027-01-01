import { describe, expect, it } from 'vitest';

import { toAnnouncementVolumes } from '../../src/announcement/announcement';

describe('the volumes of the announcements', () => {
  it('are 100% until you change them', () => {
    expect(toAnnouncementVolumes(undefined)).toEqual({ voice: 100, defaultSound: 100 });
  });

  it('are from 0% to 100%', () => {
    const volumes = toAnnouncementVolumes({ voice: 0, defaultSound: 100 });

    expect(volumes).toEqual({ voice: 0, defaultSound: 100 });
  });

  it.each([101, -1, 30.5, 'loud', null])('reads the saved volume %o as 100%', voice => {
    const volumes = toAnnouncementVolumes({ voice, defaultSound: 30 });

    expect(volumes).toEqual({ voice: 100, defaultSound: 30 });
  });
});
