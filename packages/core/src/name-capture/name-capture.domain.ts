export interface CapturedItem {
  id: string;
  isEditorWanted: boolean;
}

export interface NameCaptureRequest {
  name: string;
  operationId?: string;
}

export type NameCaptureRejection = 'invalidName' | 'unauthorized' | 'forbidden';

export type NameCaptureResult =
  | { type: 'created'; id: string }
  | { type: 'nameRefused'; message: string }
  | { type: 'rejected'; rejection: NameCaptureRejection };

export type CreateNamedItem = (
  request: NameCaptureRequest,
  signal: AbortSignal
) => Promise<NameCaptureResult>;

export interface NameCaptureEffects {
  finishCapture(item: CapturedItem): void;
  refreshItems(): void;
}

export interface NameCaptureContext {
  request: NameCaptureRequest;
  isEditorWanted: boolean;
  unconfirmedRequest: NameCaptureRequest | null;
  isSaveUnconfirmed: boolean;
  nameError: string | null;
  saveRejection: NameCaptureRejection | null;
}

export type NameCaptureEvent =
  | { type: 'nameChanged' }
  | { type: 'submitted'; name: string; operationId: string; isEditorWanted: boolean }
  | { type: 'saved'; id: string }
  | { type: 'nameRefused'; message: string }
  | { type: 'saveRefused'; rejection: NameCaptureRejection }
  | { type: 'saveUnconfirmed' };

export interface NameCaptureMachineTypes {
  context: NameCaptureContext;
  events: NameCaptureEvent;
}

export interface NameCapturePieceInput {
  context: NameCaptureContext;
  event: NameCaptureEvent;
}

export const initialNameCaptureContents: NameCaptureContext = {
  request: { name: '' },
  isEditorWanted: false,
  unconfirmedRequest: null,
  isSaveUnconfirmed: false,
  nameError: null,
  saveRejection: null,
};
