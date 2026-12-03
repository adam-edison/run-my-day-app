import { findSavedApp } from '../e2e/ios/saved-app';

const { key } = findSavedApp();
process.stdout.write(`key=${key}\n`);
