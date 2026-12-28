import type {
  CreateLabelRequest,
  DeleteLabelRequest,
  MoveLabelRequest,
  UpdateLabelRequest,
} from '@run-my-day/core/label';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import { toRejection } from '../../server-connection/server-connection.error';
import type {
  LabelApiClientInput,
  LabelServerInterface,
  LabelServerRejection,
  LabelServerResult,
} from '../label.domain';

const REJECTION_BY_CODE: Partial<Record<string, LabelServerRejection>> = {
  BAD_REQUEST: 'invalid',
  NOT_FOUND: 'notFound',
  CONFLICT: 'moveRefused',
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
};

export class LabelApiClient implements LabelServerInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: LabelApiClientInput) {
    this.serverConnection = serverConnection;
  }

  createLabel(request: CreateLabelRequest, signal: AbortSignal): Promise<LabelServerResult> {
    const answer = this.serverConnection.rpc.labels.create(request, { signal });
    return toServerResult(answer);
  }

  updateLabel(request: UpdateLabelRequest, signal: AbortSignal): Promise<LabelServerResult> {
    const answer = this.serverConnection.rpc.labels.update(request, { signal });
    return toServerResult(answer);
  }

  moveLabel(request: MoveLabelRequest, signal: AbortSignal): Promise<LabelServerResult> {
    const answer = this.serverConnection.rpc.labels.move(request, { signal });
    return toServerResult(answer);
  }

  deleteLabel(request: DeleteLabelRequest, signal: AbortSignal): Promise<LabelServerResult> {
    const answer = this.serverConnection.rpc.labels.delete(request, { signal });
    return toServerResult(answer);
  }
}

async function toServerResult(answer: Promise<unknown>): Promise<LabelServerResult> {
  try {
    await answer;
    return { type: 'saved' };
  } catch (error) {
    return toRejection(error, REJECTION_BY_CODE);
  }
}
