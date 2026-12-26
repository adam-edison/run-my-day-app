import { createORPCClient } from '@orpc/client';
import { RPCLink } from '@orpc/client/fetch';
import { SimpleCsrfProtectionLinkPlugin } from '@orpc/client/plugins';
import { ResponseValidationPlugin } from '@orpc/contract/plugins';
import { CLIENT_ID_HEADER, contract, RPC_PATH } from '@run-my-day/core/contract';

import type { ContractVersionCheckInterface } from '../../app-update/app-update.domain';
import type {
  RpcClient,
  ServerConnectionClientInput,
  ServerConnectionInterface,
} from '../server-connection.domain';

import { ServerRequestError } from '../server-connection.error';

const UNAUTHORIZED_STATUS = 401;
const UPLOAD_TIMEOUT_MILLISECONDS = 120_000;
const CHANGE_STREAM_PATH = `${RPC_PATH}/deviceSync/watchChanges`;

export class ServerConnectionClient implements ServerConnectionInterface {
  readonly serverOrigin: string;
  readonly rpc: RpcClient;
  private readonly clientId: string;
  private readonly requestTimeoutMilliseconds: number;
  private readonly contractVersionCheck: ContractVersionCheckInterface;
  private readonly unauthorizedListeners = new Set<() => void>();

  constructor({
    serverOrigin,
    clientId = '',
    requestTimeoutMilliseconds,
    contractVersionCheck,
  }: ServerConnectionClientInput) {
    this.serverOrigin = serverOrigin;
    this.clientId = clientId;
    this.requestTimeoutMilliseconds = requestTimeoutMilliseconds;
    this.contractVersionCheck = contractVersionCheck;
    this.rpc = this.createRpcClient();
  }

  async fetch(input: string | URL | Request, init?: RequestInit): Promise<Response> {
    const signal = this.withDeadline(input, init);
    const options = { ...init, signal };
    const response = await this.attemptFetch(input, options);
    this.contractVersionCheck.checkResponse(response);
    return response;
  }

  onUnauthorized(listener: () => void): () => void {
    this.unauthorizedListeners.add(listener);

    return () => {
      this.unauthorizedListeners.delete(listener);
    };
  }

  private async fetchRpc(input: string | URL | Request, init?: RequestInit): Promise<Response> {
    const response = await this.fetch(input, init);

    if (response.status === UNAUTHORIZED_STATUS) {
      this.reportUnauthorized();
    }

    return response;
  }

  private reportUnauthorized(): void {
    for (const listener of this.unauthorizedListeners) {
      listener();
    }
  }

  private createRpcClient(): RpcClient {
    const link = new RPCLink({
      url: new URL(RPC_PATH, this.serverOrigin),
      headers: { [CLIENT_ID_HEADER]: this.clientId },
      plugins: [new SimpleCsrfProtectionLinkPlugin(), new ResponseValidationPlugin(contract)],
      fetch: this.fetchRpc.bind(this),
    });
    return createORPCClient<RpcClient>(link);
  }

  private async attemptFetch(
    input: string | URL | Request,
    options: RequestInit & { signal: AbortSignal }
  ): Promise<Response> {
    try {
      return await fetch(input, options);
    } catch (error) {
      throw this.toRequestError(error, options.signal);
    }
  }

  private toRequestError(error: unknown, signal: AbortSignal): ServerRequestError {
    signal.throwIfAborted();
    return new ServerRequestError(error);
  }

  private withDeadline(input: string | URL | Request, init?: RequestInit): AbortSignal {
    if (input instanceof Request && isChangeStream(input)) {
      return input.signal;
    }

    const isUpload = init?.body instanceof FormData || isMultipartRequest(input);
    const timeout = isUpload ? UPLOAD_TIMEOUT_MILLISECONDS : this.requestTimeoutMilliseconds;
    const deadline = AbortSignal.timeout(timeout);

    if (init?.signal) {
      return AbortSignal.any([init.signal, deadline]);
    }

    if (input instanceof Request) {
      return AbortSignal.any([input.signal, deadline]);
    }

    return deadline;
  }
}

function isChangeStream({ url }: Request): boolean {
  return new URL(url).pathname === CHANGE_STREAM_PATH;
}

function isMultipartRequest(input: string | URL | Request): boolean {
  const contentType = input instanceof Request ? input.headers.get('content-type') : null;
  return contentType?.startsWith('multipart/form-data') ?? false;
}
