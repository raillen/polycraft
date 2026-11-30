// Contrato versionado compartilhado pela ponte local, pelo MCP e pela API pública.
export const agentApiVersion = 1;

export interface AgentError {
  code: string;
  message: string;
}

export interface AgentEnvelope {
  apiVersion: number;
  ok: boolean;
  result?: unknown;
  errors?: AgentError[];
}

export function envelope(ok: boolean, result?: unknown, errors?: AgentError[]): AgentEnvelope {
  return errors ? { apiVersion: agentApiVersion, ok, errors } : { apiVersion: agentApiVersion, ok, result };
}

export class RateLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(private readonly limit: number, private readonly windowMs: number) {}

  allow(key: string, now = Date.now()): boolean {
    const recent = (this.hits.get(key) ?? []).filter(timestamp => now - timestamp < this.windowMs);
    if (recent.length >= this.limit) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(now);
    this.hits.set(key, recent);
    return true;
  }
}

export function isAuthorized(header: string | undefined, token: string | undefined): boolean {
  if (!token) return true;
  return header === `Bearer ${token}`;
}