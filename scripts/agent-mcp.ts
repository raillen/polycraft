import readline from 'node:readline';
import { readFileSync } from 'node:fs';
import { createAgentStudio } from '../src/core/agent-api';
import type { PresetName } from '../src/model/presets';

// MCP server stdio: adaptador fino sobre o registro de comandos do PolyCraft.
// Uso: npm run agent:mcp  (cliente MCP conecta via stdio)
const preset = (process.env.AGENT_PRESET ?? 'modernHouse') as PresetName;
const studio = createAgentStudio(preset);

const resources = [
  { uri: 'polycraft://state', name: 'Estado da sessão', mimeType: 'application/json' },
  { uri: 'polycraft://parts', name: 'Grafo de peças', mimeType: 'application/json' },
  { uri: 'polycraft://metrics', name: 'Métricas da cena', mimeType: 'application/json' },
  { uri: 'polycraft://roadmap', name: 'Roadmap', mimeType: 'text/markdown' },
  { uri: 'polycraft://changelog', name: 'Changelog', mimeType: 'text/markdown' },
];

function send(message: unknown) {
  process.stdout.write(`${JSON.stringify(message)}\n`);
}

function reply(id: unknown, result: unknown) {
  send({ jsonrpc: '2.0', id, result });
}

function replyError(id: unknown, code: number, message: string) {
  send({ jsonrpc: '2.0', id, error: { code, message } });
}

function resourceText(uri: string): string {
  if (uri === 'polycraft://state') return JSON.stringify(studio.getState());
  if (uri === 'polycraft://parts') return JSON.stringify(studio.runCommand('scene.graph').result);
  if (uri === 'polycraft://metrics') return JSON.stringify(studio.runCommand('scene.metrics').result);
  if (uri === 'polycraft://roadmap') return readFileSync(new URL('../ROADMAP.md', import.meta.url), 'utf8');
  if (uri === 'polycraft://changelog') return readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8');
  throw new Error(`Recurso desconhecido: ${uri}`);
}

const lines = readline.createInterface({ input: process.stdin });
lines.on('line', line => {
  let request: { id?: unknown; method?: string; params?: Record<string, unknown> };
  try {
    request = JSON.parse(line);
  } catch {
    return;
  }
  const { id, method, params } = request;
  if (method === 'initialize') {
    reply(id, {
      protocolVersion: '2024-11-05',
      capabilities: { tools: {}, resources: {} },
      serverInfo: { name: 'polycraft-studio', version: '0.2.0' },
    });
    return;
  }
  if (method === 'notifications/initialized' || method === 'ping') {
    if (id !== undefined) reply(id, {});
    return;
  }
  if (method === 'tools/list') {
    reply(id, {
      tools: studio.commandSpecs.map(spec => ({
        name: spec.id,
        description: spec.description,
        inputSchema: { type: 'object', description: spec.input },
      })),
    });
    return;
  }
  if (method === 'tools/call') {
    const name = typeof params?.name === 'string' ? params.name : '';
    const result = studio.runCommand(name, params?.arguments ?? {});
    reply(id, {
      content: [{ type: 'text', text: JSON.stringify(result) }],
      isError: !result.ok,
    });
    return;
  }
  if (method === 'resources/list') {
    reply(id, { resources });
    return;
  }
  if (method === 'resources/read') {
    const uri = typeof params?.uri === 'string' ? params.uri : '';
    try {
      reply(id, { contents: [{ uri, mimeType: uri.endsWith('.md') || uri.includes('roadmap') || uri.includes('changelog') ? 'text/markdown' : 'application/json', text: resourceText(uri) }] });
    } catch (error) {
      replyError(id, -32000, error instanceof Error ? error.message : 'Recurso inválido.');
    }
    return;
  }
  if (id !== undefined) replyError(id, -32601, `Método desconhecido: ${String(method)}`);
});