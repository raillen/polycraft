import assert from 'node:assert/strict';
import { cp, mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const destination = 'verification/mushroom';
await mkdir(destination, { recursive: true });
await mkdir('dist/mushroom-house', { recursive: true });
await cp('dist/index.html', 'dist/mushroom-house/index.html');
await cp('dist/assets', 'dist/mushroom-house/assets', { recursive: true });
const server = spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], { stdio: 'inherit' });
try {
  for (let attempt = 0; attempt < 60; attempt++) {
    try { if ((await fetch('http://127.0.0.1:4173')).ok) break; } catch { /* server is starting */ }
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  const browser = await chromium.launch({ headless: true, args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, acceptDownloads: true });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.goto('http://127.0.0.1:4173', { waitUntil: 'networkidle' });
    await page.locator('#viewport-canvas').waitFor();
    assert.ok(await page.locator('#viewport-canvas').evaluate(canvas => Boolean((canvas as HTMLCanvasElement).getContext('webgl2') || (canvas as HTMLCanvasElement).getContext('webgl'))));
    await page.waitForTimeout(500);
    await page.locator('#viewport-canvas').screenshot({ path: destination + '/baseline-modern.png' });
    await page.locator('#asset-category').selectOption('organic');
    await page.getByRole('button', { name: /Casa-cogumelo/ }).waitFor();
    await page.waitForTimeout(750);
    await page.locator('#viewport-canvas').screenshot({ path: destination + '/rounded-standard.png' });
    await page.locator('#btn-shader-menu').click();
    await page.locator('[data-shader-id="realisticLowPoly"]').click();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(1000);
    await page.locator('#viewport-canvas').screenshot({ path: destination + '/rounded-realistic.png' });
    await page.locator('#inspector-tab-geometry').click();
    await page.locator('#mushroom-capProfile').selectOption('umbrella');
    await page.locator('#mushroom-windowCount').fill('4');
    await page.locator('#mushroom-windowCount').press('Tab');
    await page.waitForTimeout(750);
    await page.locator('#mushroom-capAsymmetry').fill('0.20');
    await page.locator('#mushroom-capAsymmetry').press('Tab');
    await page.locator('#viewport-canvas').screenshot({ path: destination + '/umbrella-realistic.png' });
    await page.locator('#mushroom-capProfile').selectOption('bell');
    for (const [key, value] of [['widthScale', '1.45'], ['depthScale', '1.2'], ['bendX', '0.25'], ['bendZ', '-0.2'], ['twist', '6']]) {
      await page.locator('#mushroom-' + key).fill(value);
      await page.locator('#mushroom-' + key).press('Tab');
    }
    await page.locator('#mushroom-capFinish').selectOption('weathered');
    await page.waitForTimeout(750);
    await page.locator('#viewport-canvas').screenshot({ path: destination + '/bent-weathered.png' });
    await page.getByRole('button',{name:'Zerar contorções'}).click();
    for(const key of ['bendX','bendZ','twist','capAsymmetry']) assert.equal(await page.locator('#mushroom-'+key).inputValue(),'0');
    await page.locator('#viewport-canvas').screenshot({path:destination+'/straight-weathered.png'});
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
    await page.locator('#mushroom-decor-doorOpening').fill('45');
    await page.locator('#mushroom-decor-doorOpening').press('Tab');
    await page.locator('#inspector-tab-geometry').click();
    await page.locator('#mushroom-stemHeight').fill('5.2');
    await page.locator('#mushroom-stemHeight').press('Tab');
    await page.locator('#mushroom-palette').selectOption('gold');
    await page.locator('#inspector-tab-architecture').click();
    await page.locator('#mushroom-decor-upperStorey').check();
    await page.waitForTimeout(700);
    await page.locator('#viewport-canvas').screenshot({ path: destination + '/decorated-witch.png' });
    await page.locator('#mushroom-decor-theme').selectOption('bio');
    await page.waitForTimeout(500);
    await page.locator('#viewport-canvas').screenshot({ path: destination + '/decorated-bio.png' });
    await page.locator('#btn-day-night').click();
    await page.waitForTimeout(750);
    await page.locator('#viewport-canvas').screenshot({ path: destination + '/umbrella-night.png' });
    const download = page.waitForEvent('download');
    await page.locator('#btn-export-json').click();
    const recipe = await download;
    await recipe.saveAs(destination + '/recipe.json');
    const objectDownload = page.waitForEvent('download');
    await page.locator('#btn-export-obj').click();
    await (await objectDownload).saveAs(destination + '/mushroom.obj');
    await page.locator('#inspector-tab-models').click();
    await page.locator('#asset-category').selectOption('buildings');
    await page.waitForTimeout(400);
    await page.goto('http://127.0.0.1:4173/mushroom-house/', { waitUntil: 'networkidle' });
    await page.getByRole('link', { name: 'Voltar ao editor principal' }).waitFor();
    assert.equal(await page.locator('#asset-category').inputValue(), 'organic');
    assert.equal(await page.locator('#active-shader-label').textContent(), 'Realistic Low Poly');
    await page.locator('#viewport-canvas').screenshot({ path: destination + '/dedicated-preview.png' });
    assert.deepEqual(errors, [], 'Browser or shader errors');
  } finally { await browser.close(); }
} finally { server.kill(); }
