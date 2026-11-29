import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { test } from 'node:test';
import { surfaceTextureKeys } from '../src/model/surfaces';

const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const assetRoot = new URL('../src/assets/realistic/', import.meta.url);

test('todas as superfícies possuem os três mapas PBR em 512 × 512', async () => {
  for (const surface of surfaceTextureKeys) {
    for (const name of ['base-color.png', 'normal.png', 'orm.png']) {
      const url = new URL(`${surface}/${name}`, assetRoot);
      const [details, png] = await Promise.all([stat(url), readFile(url)]);
      assert.ok(details.size > 100, `${surface}/${name}: arquivo vazio`);
      assert.deepEqual(png.subarray(0, 8), pngSignature, `${surface}/${name}: PNG inválido`);
      assert.equal(png.readUInt32BE(16), 512, `${surface}/${name}: largura`);
      assert.equal(png.readUInt32BE(20), 512, `${surface}/${name}: altura`);
    }
  }
});