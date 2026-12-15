import { describe, expect, it } from 'vitest';

import {
  CONTRACT_VERSION,
  isBelowLowestSupportedVersion,
  toLowestSupportedContractVersion,
} from '../../src/contract-version/contract-version';

describe('CONTRACT_VERSION', () => {
  describe('with the version field', () => {
    it('follows the semver release format', () => {
      const semverReleasePattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
      expect(CONTRACT_VERSION).toMatch(semverReleasePattern);
    });
  });
});

describe('isBelowLowestSupportedVersion', () => {
  describe('with a build contract version of 1.4.0', () => {
    it('is below the lowest supported version 2.0.0', () => {
      expect(isBelowLowestSupportedVersion('1.4.0', '2.0.0')).toBe(true);
    });

    it('is not below the lowest supported version 1.0.0', () => {
      expect(isBelowLowestSupportedVersion('1.4.0', '1.0.0')).toBe(false);
    });

    it('is not below the lowest supported version 0.0.0', () => {
      expect(isBelowLowestSupportedVersion('1.4.0', '0.0.0')).toBe(false);
    });

    it('is not below the malformed version 2.0', () => {
      expect(isBelowLowestSupportedVersion('1.4.0', '2.0')).toBe(false);
    });
  });
});

describe('toLowestSupportedContractVersion', () => {
  describe('with the contract version 2.3.1', () => {
    it('returns 2.0.0', () => {
      expect(toLowestSupportedContractVersion('2.3.1')).toBe('2.0.0');
    });
  });

  describe('with the malformed contract version 2.3', () => {
    it('throws an error that names the version', () => {
      expect(() => toLowestSupportedContractVersion('2.3')).toThrow(
        'Expected a <major>.<minor>.<patch> version instead of "2.3"'
      );
    });
  });
});
