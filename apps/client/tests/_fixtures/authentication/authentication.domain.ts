export interface SessionValidityCheck {
  data: object | null;
  isPending: boolean;
  error: { status?: number } | null;
}

export interface NewAccount {
  name: string;
  email: string;
  password: string;
}

export interface PendingRequestMock {
  mockReturnValueOnce: (value: never) => unknown;
}
