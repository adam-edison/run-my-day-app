import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from 'node:crypto';

import { z } from 'zod';

import type { AppConfig } from '../app-config.domain';
import type { CalendarCryptoClientInterface, ConnectionAttempt, ProofKey } from './calendar.domain';
import type { ChannelIdentity } from './calendar-watch.domain';
import { CalendarNotConfiguredError } from './calendar.error';

const ALGORITHM = 'aes-256-gcm';
const IV_BYTES = 12;
const TAG_BYTES = 16;
const CODE_VERIFIER_BYTES = 32;
const FORMAT_VERSION = 'v1';

const attemptSchema = z.strictObject({ codeVerifier: z.string(), expiresAt: z.number() });

export class CalendarCryptoClient implements CalendarCryptoClientInterface {
  private readonly key: Buffer | null;

  constructor({ config }: { config: AppConfig }) {
    this.key = config.googleCalendar.credentials?.tokenEncryptionKey ?? null;
  }

  createProofKey(): ProofKey {
    const codeVerifier = randomBytes(CODE_VERIFIER_BYTES).toString('base64url');
    const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url');
    return { codeVerifier, codeChallenge };
  }

  sealAttempt(attempt: ConnectionAttempt, associatedData: string): string {
    const attemptText = JSON.stringify(attempt);
    return this.encrypt(attemptText, associatedData);
  }

  openAttempt(sealed: string, associatedData: string): ConnectionAttempt {
    const attemptText = this.decrypt(sealed, associatedData);
    const attempt: unknown = JSON.parse(attemptText);
    return attemptSchema.parse(attempt);
  }

  createChannel(userId: string): ChannelIdentity {
    const channelId = randomUUID();
    const channelData = toChannelData(channelId);
    return { channelId, channelToken: this.encrypt(userId, channelData) };
  }

  openChannel({ channelId, channelToken }: ChannelIdentity): string {
    const channelData = toChannelData(channelId);
    return this.decrypt(channelToken, channelData);
  }

  encrypt(plaintext: string, associatedData: string): string {
    const key = this.requireKey();
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv(ALGORITHM, key, iv);
    const data = Buffer.from(associatedData);
    cipher.setAAD(data);
    const encrypted = [cipher.update(plaintext, 'utf8'), cipher.final()];
    const ciphertext = Buffer.concat(encrypted);
    const parts = [iv, cipher.getAuthTag(), ciphertext].map(part => part.toString('base64url'));
    return [FORMAT_VERSION, ...parts].join('.');
  }

  decrypt(encrypted: string, associatedData: string): string {
    const [version, iv = '', tag = '', ciphertext = ''] = encrypted.split('.');

    if (version !== FORMAT_VERSION) {
      throw new Error('The encrypted value has an unknown format');
    }

    const key = this.requireKey();
    const ivBytes = Buffer.from(iv, 'base64url');
    const decipher = createDecipheriv(ALGORITHM, key, ivBytes, { authTagLength: TAG_BYTES });
    const data = Buffer.from(associatedData);
    const tagBytes = Buffer.from(tag, 'base64url');
    const ciphertextBytes = Buffer.from(ciphertext, 'base64url');
    decipher.setAAD(data);
    decipher.setAuthTag(tagBytes);
    const decrypted = [decipher.update(ciphertextBytes), decipher.final()];
    return Buffer.concat(decrypted).toString('utf8');
  }

  private requireKey(): Buffer {
    if (this.key === null) {
      throw new CalendarNotConfiguredError();
    }

    return this.key;
  }
}

function toChannelData(channelId: string): string {
  return `calendar-channel:${channelId}`;
}
