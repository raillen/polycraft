import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { test } from 'node:test';

test('ponte local expõe comandos e introspecção por HTTP', async () => {
  const port = 8791;
  const child = spawn(process.execPath, ['--import', 'tsx', 'scripts/agent-bridge.ts'], {
    env: { ...process.env, AGENT_PORT: String(port), AGENT_PRESET: 'mountainChalet' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  try {
    await once(child.stdout, 'data');
    const base = `http://127.0.0.1:${port}`;
    const commands = await (await fetch(`${base}/commands`)).json() as { ok: boolean; result: { id: string }[] };
    assert.ok(commands.ok);
    assert.ok(commands.result.some(command => command.id === 'scene.supports'));

    const response = await fetch(`${base}/command`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id: 'scene.query', input: { namePrefix: 'VerandaPost_' } }),
    });
    const payload = await response.json() as { ok: boolean; result: { name: string }[]; apiVersion: number };
    assert.ok(payload.ok);
    assert.equal(payload.apiVersion, 1);
    assert.ok(payload.result.length > 0);

    const state = await (await fetch(`${base}/state`)).json() as { ok: boolean };
    assert.ok(state.ok);
  } finally {
    child.kill();
  }
});