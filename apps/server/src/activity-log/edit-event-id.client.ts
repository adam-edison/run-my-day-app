import { createHash } from 'node:crypto';

import type { EditEventIdClientInterface } from './activity-log.domain';

const UUID_VERSION_5 = 0x50;
const UUID_VARIANT_RFC_4122 = 0x80;

export class EditEventIdClient implements EditEventIdClientInterface {
  toStepEventId(editEventId: string, stepId: string): string {
    const namespaceHex = editEventId.replaceAll('-', '');
    const namespace = Buffer.from(namespaceHex, 'hex');
    const hash = createHash('sha1').update(namespace).update(stepId, 'utf8').digest();
    const bytes = hash.subarray(0, 16);
    bytes[6] = ((bytes[6] ?? 0) & 0x0f) | UUID_VERSION_5;
    bytes[8] = ((bytes[8] ?? 0) & 0x3f) | UUID_VARIANT_RFC_4122;
    const hex = bytes.toString('hex');
    return [
      hex.slice(0, 8),
      hex.slice(8, 12),
      hex.slice(12, 16),
      hex.slice(16, 20),
      hex.slice(20, 32),
    ].join('-');
  }
}
