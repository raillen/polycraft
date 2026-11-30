import http from 'node:http';
import { createAgentStudio } from '../src/core/agent-api';
import { agentApiVersion, envelope, isAuthorized, RateLimiter } from '../src/agent/protocol';
import type { PresetName } from '../src/model/presets';

// Ponte local para code agents: HTTP JSON + SSE de eventos.
// Uso: AGENT_PORT=8787 AGENT_TOKEN=... npm run agent:bridge
const preset = (process.env.AGENT_PRESET ?? 'modernHouse') as PresetName;
const studio = createAgentStudio(preset);
const token = process.env.AGENT_TOKEN;
const limiter = new RateLimiter(240, 60_000);
const clients = new Set<http.ServerResponse>();

function broadcast(event: string, payload: unknown) {
  const message = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of clients) client.write(message);
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost');
  const remote = request.socket.remoteAddress ?? 'local';
  if (!limiter.allow(remote)) {
    response.writeHead(429, { 'content-type': 'application/json' });
    response.end(JSON.stringify(envelope(false, undefined, [{ code: 'rate.limited', message: 'Limite de requisições excedido.' }])));
    return;
  }
  if (!isAuthorized(request.headers.authorization, token)) {
    response.writeHead(401, { 'content-type': 'application/json' });
    response.end(JSON.stringify(envelope(false, undefined, [{ code: 'auth.required', message: 'Token ausente ou inválido.' }])));
    return;
  }
  if (url.pathname === '/events') {
    response.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' });
    response.write(`event: hello\ndata: ${JSON.stringify({ apiVersion: agentApiVersion })}\n\n`);
    clients.add(response);
    request.on('close', () => clients.delete(response));
    return;
  }
  if (request.method === 'GET' && url.pathname === '/commands') {
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end(JSON.stringify(envelope(true, studio.commandSpecs)));
    return;
  }
  if (request.method === 'GET' && url.pathname === '/state') {
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end(JSON.stringify(envelope(true, studio.getState())));
    return;
  }
  if (request.method === 'POST' && url.pathname === '/command') {
    let body = '';
    request.on('data', chunk => { body += chunk; });
    request.on('end', () => {
      try {
        const parsed = JSON.parse(body) as { id?: unknown; input?: unknown };
        if (typeof parsed.id !== 'string') {
          response.writeHead(400, { 'content-type': 'application/json' });
          response.end(JSON.stringify(envelope(false, undefined, [{ code: 'command.invalid', message: 'Informe o id do comando.' }])));
          return;
        }
        const result = studio.runCommand(parsed.id, parsed.input);
        broadcast('command', { id: parsed.id, ok: result.ok });
        response.writeHead(result.ok ? 200 : 400, { 'content-type': 'application/json' });
        response.end(JSON.stringify(envelope(result.ok, result.result, result.errors)));
      } catch {
        response.writeHead(400, { 'content-type': 'application/json' });
        response.end(JSON.stringify(envelope(false, undefined, [{ code: 'json.invalid', message: 'Corpo JSON inválido.' }])));
      }
    });
    return;
  }
  response.writeHead(404, { 'content-type': 'application/json' });
  response.end(JSON.stringify(envelope(false, undefined, [{ code: 'route.unknown', message: 'Rota desconhecida.' }])));
});

const port = Number(process.env.AGENT_PORT ?? 8787);
server.listen(port, () => {
  console.log(`PolyCraft agent bridge em http://127.0.0.1:${port} (apiVersion ${agentApiVersion})`);
});