export type FileTexts = Record<string, string>;

export type SettingsPerConfig = Record<string, Record<string, string>>;

export interface FakeBehavior {
  script: string;
  timeoutMilliseconds: number;
}

export interface VarlockBehavior {
  script: string;
  timeoutMilliseconds: number;
}

export interface HookRewrite {
  rewrittenText: string;
  settings: SettingsPerConfig;
}
