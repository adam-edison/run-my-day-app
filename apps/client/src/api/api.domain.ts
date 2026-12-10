import type { ContractRouterClient } from '@orpc/contract';
import type { contract } from '@run-my-day/core/contract';

export type RpcClient = ContractRouterClient<typeof contract>;
