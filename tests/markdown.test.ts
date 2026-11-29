import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderMarkdown } from '../src/ui/markdown';

test('renderiza títulos, listas e tarefas do roadmap', () => {
  const html = renderMarkdown('# Título\n\n## Seção\n\n- item **forte**\n- [ ] pendente\n- [x] feito');
  assert.match(html, /<h1>Título<\/h1>/);
  assert.match(html, /<h2>Seção<\/h2>/);
  assert.match(html, /<li>item <strong>forte<\/strong><\/li>/);
  assert.match(html, /<li class="task">pendente<\/li>/);
  assert.match(html, /<li class="task done">feito<\/li>/);
});

test('renderiza tabelas e escapa HTML', () => {
  const html = renderMarkdown('| A | B |\n| --- | --- |\n| 1 | **2** |\n\n<script>alert(1)</script>');
  assert.match(html, /<table>/);
  assert.match(html, /<th>A<\/th>/);
  assert.match(html, /<td><strong>2<\/strong><\/td>/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
});

test('links externos abrem em nova aba e links internos viram texto', () => {
  const html = renderMarkdown('[Externo](https://example.com) e [Interno](docs/x.md)');
  assert.match(html, /<a href="https:\/\/example.com" target="_blank" rel="noreferrer">Externo<\/a>/);
  assert.match(html, /Interno/);
  assert.doesNotMatch(html, /href="docs\/x.md"/);
});

test('código inline não sofre formatação', () => {
  const html = renderMarkdown('Use `**x**` e **y**.');
  assert.match(html, /<code>\*\*x\*\*<\/code>/);
  assert.match(html, /<strong>y<\/strong>/);
});