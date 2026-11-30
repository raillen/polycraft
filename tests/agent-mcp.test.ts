import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import readline from 'node:readline';
import { test } from 'node:test';

test('MCP stdio lista tools e executa comandos do PolyCraft', async () => {
  const child = spawn(process.execPath, ['--import', 'tsx', 'scripts/agent-mcp.ts'], {
    env: { ...process.env, AGENT_PRESET: 'mountainChalet' },
    stdio: ['pipe', 'pipe', 'inherit'],
  });
  const lines = readline.createInterface({ input: child.stdout });
  const iterator = lines[Symbol.asyncIterator]();
  async function nextMessage() {
    const { value } = await iterator.next();
    return JSON.parse(String(value)) as { id?: number; result?: Record<string, unknown> };
  }
  function send(message: unknown) {
    child.stdin.write(`${JSON.stringify(message)}\n`);
  }
  try {
    send({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });
    const initialized = await nextMessage();
    assert.equal(initialized.id, 1);
    assert.ok(initialized.result?.serverInfo);

    send({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
    const tools = await nextMessage();
    const list = tools.result?.tools as { name: string }[];
    assert.ok(list.some(tool => tool.name === 'scene.supports'));

    send({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'scene.metrics', arguments: {} } });
    const call = await nextMessage();
    const content = call.result?.content as { text: string }[];
    const parsed = JSON.parse(content[0]?.text ?? '{}') as { ok: boolean; result: { triangles: number } };
    assert.ok(parsed.ok);
    assert.ok(parsed.result.triangles > 0);

    send({ jsonrpc: '2.0', id: 4, method: 'resources/read', params: { uri: 'polycraft://changelog' } });
    const resource = await nextMessage();
    const contents = resource.result?.contents as { text: string }[];
    assert.ok((contents[0]?.text ?? '').includes('Changelog'));
  } finally {
    child.kill();
  }
});