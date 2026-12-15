import { describe, expect, it, vi } from 'vitest';

import { AppUpdateClient } from '../../../src/app-update/api/app-update.client.web';
import {
  ServiceWorkerFake,
  UpdatingRegistrationFake,
} from '../../_fakes/app-update/service-worker.fake';
import {
  stubPageReload,
  stubServiceWorkerRegistration,
} from '../../_fixtures/app-update/service-worker-browser';

describe('reload into a supported build', () => {
  describe('without service worker support in the browser', () => {
    it('reloads the page', async () => {
      const pageReloads = stubPageReload();
      vi.stubGlobal('navigator', {});

      await new AppUpdateClient().reloadIntoSupportedBuild();

      expect(pageReloads).toEqual(['reload']);
    });
  });

  describe('without a service worker registration', () => {
    it('reloads the page', async () => {
      const pageReloads = stubPageReload();
      stubServiceWorkerRegistration(undefined);

      await new AppUpdateClient().reloadIntoSupportedBuild();

      expect(pageReloads).toEqual(['reload']);
    });
  });

  describe('with a new service worker that fails to install', () => {
    it('rejects without a reload', async () => {
      const pageReloads = stubPageReload();
      const newWorker = new ServiceWorkerFake();
      stubServiceWorkerRegistration(new UpdatingRegistrationFake(newWorker, 'redundant'));

      const reloading = new AppUpdateClient().reloadIntoSupportedBuild();

      await expect(reloading).rejects.toThrow('The new service worker did not install');
      expect(pageReloads).toEqual([]);
    });
  });

  describe('with a new service worker that installs', () => {
    it('asks the new worker to activate and reloads after the activation', async () => {
      const pageReloads = stubPageReload();
      const newWorker = new ServiceWorkerFake();
      stubServiceWorkerRegistration(new UpdatingRegistrationFake(newWorker, 'installed'));

      await new AppUpdateClient().reloadIntoSupportedBuild();
      const reloadsBeforeActivation = [...pageReloads];
      newWorker.changeState('activated');

      expect({ messages: newWorker.messages, reloadsBeforeActivation, pageReloads }).toEqual({
        messages: [{ type: 'SKIP_WAITING' }],
        reloadsBeforeActivation: [],
        pageReloads: ['reload'],
      });
    });
  });
});

describe('reload into a new build', () => {
  describe('without a waiting service worker', () => {
    it('reloads the page', async () => {
      const pageReloads = stubPageReload();
      stubServiceWorkerRegistration({ waiting: null });

      await new AppUpdateClient().reloadIntoNewBuild();

      expect(pageReloads).toEqual(['reload']);
    });
  });
});
