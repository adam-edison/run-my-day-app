interface RpcStep {
  id: string;
  title: string;
  estimateSeconds: number;
}

export interface RpcBody {
  json: { steps: RpcStep[]; timeSpentSeconds: number | null };
}
