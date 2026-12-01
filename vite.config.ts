import tailwind from 'tailwindcss';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build, defineConfig } from 'vite';
import type { Plugin } from 'vite';

const packageVersion = (JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
) as { version: string }).version;

function standalonePresentation(): Plugin {
  const moduleName = 'virtual:polycraft-presentation';
  const resolvedModule = `\0${moduleName}`;
  return {
    name: 'polycraft-presentation',
    resolveId(source) {
      return source === moduleName ? resolvedModule : undefined;
    },
    async load(identifier) {
      if (identifier !== resolvedModule) return;
      const result = await build({
        configFile: false,
        logLevel: 'error',
        build: {
          write: false,
          lib: {
            entry: fileURLToPath(new URL('./src/export/presentation-viewer.ts', import.meta.url)),
            name: 'PolyCraftPresentation',
            formats: ['iife'],
          },
        },
      });
      const outputs = Array.isArray(result) ? result : [result];
      const files = outputs.flatMap(output => 'output' in output ? output.output : []);
      const entry = files[0];
      if (!entry || files.length !== 1 || entry.type !== 'chunk' || entry.imports.length || entry.dynamicImports.length) {
        throw new Error('A apresentação precisa de um único script autônomo.');
      }
      return `export const presentationScript = ${JSON.stringify(entry.code)};`;
    },
  };
}

export default defineConfig({
  base: './',
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    hmr: process.env.DISABLE_HMR !== 'true',
  },
  define: { __APP_VERSION__: JSON.stringify(packageVersion) },
  plugins: [standalonePresentation()],
  css: {
    postcss: {
      plugins: [
        tailwind({
          content: ['./index.html', './src/**/*.ts'],
          theme: {
            extend: {
              fontFamily: {
                sans: ['Inter', 'sans-serif'],
                mono: ['JetBrains Mono', 'monospace'],
              },
              colors: {
                brand: {
                  50: '#e2f1ed',
                  100: '#cde8df',
                  500: '#238577',
                  600: '#126257',
                  700: '#0b4d44',
                },
              },
            },
          },
        }),
      ],
    },
  },
});
