import { expect, test } from '@playwright/test';

test('fails on the first try and passes on the second', ({ baseURL: _baseURL }, testInfo) => {
  expect(testInfo.retry).toBe(1);
});
