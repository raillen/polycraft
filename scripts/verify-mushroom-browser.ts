import assert from 'node:assert/strict';
import { cp, mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { chromium, type Page } from 'playwright';

const destination = 'verification/mushroom';
await mkdir(destination, { recursive: true });
await mkdir('dist/mushroom-house', { recursive: true });
await cp('dist/index.html', 'dist/mushroom-house/index.html');
await cp('dist/assets', 'dist/mushroom-house/assets', { recursive: true });
const server = spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], { stdio: 'inherit' });

async function exportFile(page: Page, format: 'glb' | 'json' | 'obj', destination: string) {
  const trigger = page.locator('#btn-export');
  if (trigger.getAttribute('aria-expanded') !== 'true') await trigger.click();
  const downloadPromise = page.waitForEvent('download');
  await page.locator('#btn-export-' + format).click();
  const download = await downloadPromise;
  await download.saveAs(destination);
  if (trigger.getAttribute('aria-expanded') === 'true') await page.keyboard.press('Escape');
}

try {
  for (let attempt = 0; attempt < 60; attempt++) {
    try { if ((await fetch('http://127.0.0.1:4173')).ok) break; } catch { /* server is starting */ }
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 700 }, acceptDownloads: true });
    const errors: string[] = [];
    page.on('pageerror', error => { errors.push(error.message); console.error('PAGEERROR:', error.message); });
    page.on('console', message => {
      if (message.type() === 'error') {
        errors.push(message.text());
        console.error('CONSOLE:', message.text());
      }
    });
    await page.goto('http://127.0.0.1:4173', { waitUntil: 'networkidle' });
    await page.locator('#viewport-canvas').waitFor();
    assert.ok(await page.locator('#viewport-canvas').evaluate(canvas => Boolean((canvas as HTMLCanvasElement).getContext('webgl2') || (canvas as HTMLCanvasElement).getContext('webgl'))));
    await page.waitForTimeout(500);
    await page.screenshot({ path: destination + '/baseline-modern.png' });
    await page.locator('#asset-category').selectOption('organic');
    await page.getByRole('button', { name: /Casa-cogumelo/ }).waitFor();
    await page.waitForTimeout(750);
    await page.screenshot({ path: destination + '/rounded-standard.png' });
    await page.locator('#btn-shader-menu').click();
    await page.locator('[data-shader-id="realisticLowPoly"]').click();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(1000);
    await page.screenshot({ path: destination + '/rounded-realistic.png' });
    await page.locator('#inspector-tab-geometry').click();
    await page.locator('#mushroom-detail').selectOption('compact');
    await page.screenshot({path:destination+'/compact.png'});
    await page.locator('#mushroom-detail').selectOption('high');
    await page.screenshot({path:destination+'/high-detail.png'});
    await page.locator('#mushroom-detail').selectOption('standard');
    await page.locator('#mushroom-capProfile').selectOption('umbrella');
    await page.locator('#mushroom-windowCount').fill('4');
    await page.locator('#mushroom-windowCount').press('Tab');
    await page.waitForTimeout(750);
    await page.locator('#mushroom-capAsymmetry').fill('0.20');
    await page.locator('#mushroom-capAsymmetry').press('Tab');
    await page.screenshot({ path: destination + '/umbrella-realistic.png' });
    await page.locator('#mushroom-capProfile').selectOption('bell');
    for (const [key, value] of [['widthScale', '1.45'], ['depthScale', '1.2'], ['bendX', '0.25'], ['bendZ', '-0.2'], ['twist', '6']]) {
      await page.locator('#mushroom-' + key).fill(value);
      await page.locator('#mushroom-' + key).press('Tab');
    }
    await page.locator('#mushroom-capFinish').selectOption('weathered');
    await page.waitForTimeout(750);
    await page.screenshot({ path: destination + '/bent-weathered.png' });
    await page.getByRole('button',{name:'Zerar contorções'}).click();
    for(const key of ['bendX','bendZ','twist','capAsymmetry']) assert.equal(await page.locator('#mushroom-'+key).inputValue(),'0');
    await page.screenshot({path:destination+'/straight-weathered.png'});
    await page.locator('#inspector-tab-architecture').click();
    await page.locator('#mushroom-decor-theme').selectOption('witch');
    await page.locator('#mushroom-skylight').check();
    await page.locator('#mushroom-decor-roofWindow').check();
    await page.locator('#mushroom-window-style').selectOption('rose');
    await page.locator('#mushroom-decor-door').selectOption('round');
    await page.locator('#mushroom-decor-window').selectOption('rose');
    await page.locator('#mushroom-decor-lantern').selectOption('crystal');
    await page.locator('#mushroom-decor-chimney').selectOption('spiral');
    await page.locator('#mushroom-decor-balcony').check();
    await page.locator('#mushroom-decor-awning').check();
    await page.locator('#mushroom-decor-annex').check();
    await page.locator('#mushroom-decor-spiralStairs').check();
    await page.locator('#mushroom-decor-bridge').check();
    await page.locator('#mushroom-decor-annexRadius').fill('1.5');
    await page.locator('#mushroom-decor-annexRadius').press('Tab');
    await page.locator('#mushroom-decor-roomDivider').check();
    await page.locator('#mushroom-decor-doorOpening').fill('45');
    await page.locator('#mushroom-decor-doorOpening').press('Tab');
    await page.locator('#inspector-tab-geometry').click();
    await page.locator('#mushroom-stemHeight').fill('5.2');
    await page.locator('#mushroom-stemHeight').press('Tab');
    await page.locator('#mushroom-palette').selectOption('gold');
    await page.locator('#inspector-tab-architecture').click();
    await page.locator('#mushroom-decor-upperStorey').check();
    await page.locator('#mushroom-decor-dormer').check();
    await page.locator('#mushroom-decor-interiorStairs').check();
    await page.locator('#mushroom-stained-glass').selectOption('jewel');
    await page.locator('#mushroom-door-hardware').selectOption('brass');
    await page.locator('#mushroom-decor-moss').fill('0.9');
    await page.locator('#mushroom-decor-moss').press('Tab');
    await page.locator('#mushroom-decor-wear').fill('0.9');
    await page.locator('#mushroom-decor-wear').press('Tab');
    await page.screenshot({path:destination+'/stained-glass.png'});
    await exportFile(page, 'glb', destination + '/mushroom.glb');
    const {readFile}=await import('node:fs/promises');
    const glb=await readFile(destination+'/mushroom.glb');
    assert.equal(glb.toString('ascii',0,4),'glTF');
    const gltf=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
    assert.ok(gltf.meshes.length>0 && gltf.materials.length>0 && gltf.textures.length>0);
    assert.ok(gltf.materials.some((material:{normalTexture?:unknown})=>material.normalTexture));
    // Load the actual downloaded file in a separate Three scene, not the editor's live mesh.
    const {build}=await import('esbuild');
    await build({entryPoints:['scripts/verify-glb-roundtrip.ts'],bundle:true,format:'esm',outfile:'dist/glb-roundtrip.js'});
    await cp(destination+'/mushroom.glb','dist/glb-roundtrip.glb');
    const expectedTriangles=gltf.meshes.reduce((total:number,mesh:{primitives:{indices?:number;attributes:{POSITION:number}}[]})=>total+mesh.primitives.reduce((sum,primitive)=>sum+gltf.accessors[primitive.indices??primitive.attributes.POSITION].count/3,0),0);
    const imported=await page.evaluate(async()=>{
      const url=location.origin+'/glb-roundtrip.js';
      const {verifyRoundtrip}=await import(url);
      return verifyRoundtrip(location.origin+'/glb-roundtrip.glb');
    });
    assert.equal(imported.triangles,expectedTriangles);
    assert.equal(imported.invalid,0);
    assert.ok(imported.mapped>0&&imported.normalMapped>0);
    assert.ok(imported.dimensions.every((value:number)=>Number.isFinite(value)&&value>0));
    assert.ok(imported.names.some((name:string)=>name.includes('SecondaryCap')));
    assert.ok(!imported.names.some((name:string)=>name.includes('OrganicSmoke')));
    const {writeFile}=await import('node:fs/promises');
    await writeFile(destination+'/roundtrip-report.json',JSON.stringify(imported,null,2));
    await page.locator('#glb-roundtrip-canvas').screenshot({path:destination+'/glb-roundtrip.png'});
    await page.locator('#glb-roundtrip-canvas').evaluate(canvas=>canvas.remove());

    await page.waitForTimeout(700);
    await page.screenshot({ path: destination + '/decorated-witch.png' });
    await page.locator('#mushroom-decor-theme').selectOption('bio');
    await page.waitForTimeout(500);
    await page.screenshot({ path: destination + '/decorated-bio.png' });
    await page.locator('#btn-day-night').click();
    await page.waitForTimeout(750);
    await page.screenshot({ path: destination + '/umbrella-night.png' });
    await exportFile(page, 'json', destination + '/recipe.json');
    await exportFile(page, 'obj', destination + '/mushroom.obj');
    await page.locator('#inspector-tab-models').click();
    await page.locator('#asset-category').selectOption('buildings');
    await page.waitForTimeout(400);
    await page.goto('http://127.0.0.1:4173/mushroom-house/', { waitUntil: 'networkidle' });
    await page.getByRole('link', { name: 'Voltar ao editor principal' }).waitFor();
    assert.equal(await page.locator('#asset-category').inputValue(), 'organic');
    assert.equal(await page.locator('#active-shader-label').textContent(), 'Realistic Low Poly');
    await page.screenshot({ path: destination + '/dedicated-preview.png' });
    assert.deepEqual(errors, [], 'Browser or shader errors');
  } finally { await browser.close(); }
} finally { server.kill(); }
