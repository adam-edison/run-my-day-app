interface RpcStep {
  id: string;
  title: string;
  estimateSeconds: number;
}

interface RpcStepChanges {
  steps: { changed: Partial<RpcStep>[] };
}

export interface RpcBody {
  json: { steps?: RpcStep[]; stepChanges?: RpcStepChanges; timeSpentSeconds: number | null };
}
