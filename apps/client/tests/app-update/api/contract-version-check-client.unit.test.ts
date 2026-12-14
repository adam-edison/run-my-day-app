import { describe, expect, it } from 'vitest';

import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { createVersionedResponse } from '../../_fixtures/app-update/versioned-response';

describe('ContractVersionCheckClient', () => {
  describe('with a build contract version of 1.4.0 and a lowest supported version', () => {
    it('reports an unsupported build for 2.0.0', () => {
      const contractVersionCheck = new ContractVersionCheckClient('1.4.0');
      const response = createVersionedResponse('2.0.0');

      contractVersionCheck.checkResponse(response);

      expect(contractVersionCheck.getSnapshot()).toBe('unsupported');
    });

    it('reports a supported build for 1.0.0', () => {
      const contractVersionCheck = new ContractVersionCheckClient('1.4.0');
      const response = createVersionedResponse('1.0.0');

      contractVersionCheck.checkResponse(response);

      expect(contractVersionCheck.getSnapshot()).toBe('supported');
    });

    it('reports a supported build for 0.0.0', () => {
      const contractVersionCheck = new ContractVersionCheckClient('1.4.0');
      const response = createVersionedResponse('0.0.0');

      contractVersionCheck.checkResponse(response);

      expect(contractVersionCheck.getSnapshot()).toBe('supported');
    });

    it('reports a supported build for the malformed version 2.0', () => {
      const contractVersionCheck = new ContractVersionCheckClient('1.4.0');
      const response = createVersionedResponse('2.0');

      contractVersionCheck.checkResponse(response);

      expect(contractVersionCheck.getSnapshot()).toBe('supported');
    });
  });

  describe('without the version header', () => {
    it('reports a supported build', () => {
      const contractVersionCheck = new ContractVersionCheckClient('1.4.0');
      const response = Response.json({});

      contractVersionCheck.checkResponse(response);

      expect(contractVersionCheck.getSnapshot()).toBe('supported');
    });
  });

  describe('with a lowest supported version of 2.0.0 in an earlier response', () => {
    it('reports an unsupported build for 1.0.0', () => {
      const contractVersionCheck = new ContractVersionCheckClient('1.4.0');
      const unsupportedBuildResponse = createVersionedResponse('2.0.0');
      const supportedBuildResponse = createVersionedResponse('1.0.0');

      contractVersionCheck.checkResponse(unsupportedBuildResponse);
      contractVersionCheck.checkResponse(supportedBuildResponse);

      expect(contractVersionCheck.getSnapshot()).toBe('unsupported');
    });
  });

  describe('with a subscribed listener and an unsupported build', () => {
    it('calls the listener', () => {
      const contractVersionCheck = new ContractVersionCheckClient('1.4.0');
      const listenerCalls: string[] = [];
      contractVersionCheck.subscribe(() => listenerCalls.push('unsupported build'));
      const response = createVersionedResponse('2.0.0');

      contractVersionCheck.checkResponse(response);

      expect(listenerCalls).toEqual(['unsupported build']);
    });
  });

  describe('with an unsubscribed listener and an unsupported build', () => {
    it('does not call the listener', () => {
      const contractVersionCheck = new ContractVersionCheckClient('1.4.0');
      const listenerCalls: string[] = [];
      const unsubscribe = contractVersionCheck.subscribe(() =>
        listenerCalls.push('unsupported build')
      );
      unsubscribe();
      const response = createVersionedResponse('2.0.0');

      contractVersionCheck.checkResponse(response);

      expect(listenerCalls).toEqual([]);
    });
  });
});
