/**
 * Usage entry types for the token/pricing collectors.
 */
export type UsageOrigin =
  | "cli"
  | "api"
  | "import"
  | "connector"
  | "anthropic-api"
  | "openai-api"
  | "openrouter"
  | "google-api"
  | "cursor"
  | "azure-foundry";

export type DailyUsageEntry = {
  date: string;
  tool: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  cacheCreationTokens: number;
  cacheReadTokens: number;
  costUSD: number;
  origin: UsageOrigin;
  verified: boolean;
  requestCount?: number;
};

export type SessionEntry = {
  sessionId: string;
  tool: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  cacheCreationTokens: number;
  cacheReadTokens: number;
  costUSD: number;
  lastActivity: string;
  messageCount?: number;
};

export type BlockEntry = {
  startTime: string;
  totalTokens: number;
  costUSD: number;
};

export type ToolStat = {
  name: string;
  count: number;
  errors?: number;
  tokens?: number;
};

export type AgentStat = {
  messageCount: number;
  subagentMessages: number;
  subagentTokens: number;
  totalTokens: number;
  userMessageCount?: number;
};

export type SkillStat = {
  name: string;
  count: number;
  tokens?: number;
};

export function entryTotalTokens(e: DailyUsageEntry): number {
  return (
    e.inputTokens +
    e.outputTokens +
    e.cacheCreationTokens +
    e.cacheReadTokens
  );
}

export * from "./pricing.js";
