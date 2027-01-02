import type { Express } from 'express';

export interface SignUp {
  name: string;
  email: string;
  password: string;
  invitationCode?: string;
}

export interface SignUpRequest {
  app: Express;
  headers: Record<string, string>;
}

export interface SignInRequest extends SignUpRequest {
  email: string;
  password: string;
}

export interface CookieRequest {
  app: Express;
  cookie: string;
}

export interface SignOutRequest extends CookieRequest {
  origin: string;
}
