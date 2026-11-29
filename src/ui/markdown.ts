const blockStart = /^(#{1,4}\s|```|>|(-{3,}|\*{3,})$|([-*]|\d+\.)\s|\|)/;

// Renderiza apenas o subconjunto de Markdown usado nos documentos do projeto.
// O HTML é escapado antes da formatação e links internos viram texto simples.
export function renderMarkdown(source: string) {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const output: string[] = [];
  let list: 'ul' | 'ol' | null = null;
  let index = 0;

  function closeList() {
    if (list === null) return;
    output.push(`</${list}>`);
    list = null;
  }

  while (index < lines.length) {
    const line = lines[index] ?? '';
    const trimmed = line.trim();
    if (!trimmed) {
      closeList();
      index += 1;
      continue;
    }
    if (trimmed.startsWith('```')) {
      closeList();
      index += 1;
      const code: string[] = [];
      while (index < lines.length && !(lines[index] ?? '').trim().startsWith('```')) {
        code.push(lines[index] ?? '');
        index += 1;
      }
      index += 1;
      output.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`);
      continue;
    }
    const heading = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (heading) {
      closeList();
      const level = heading[1]!.length;
      output.push(`<h${level}>${inline(heading[2]!)}</h${level}>`);
      index += 1;
      continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      closeList();
      output.push('<hr>');
      index += 1;
      continue;
    }
    if (trimmed.startsWith('|') && isTableSeparator(lines[index + 1] ?? '')) {
      closeList();
      index = renderTable(lines, index, output);
      continue;
    }
    if (trimmed.startsWith('>')) {
      closeList();
      const quote: string[] = [];
      while (index < lines.length) {
        const next = (lines[index] ?? '').trim();
        if (!next.startsWith('>')) break;
        quote.push(next.replace(/^>\s?/, ''));
        index += 1;
      }
      output.push(`<blockquote>${inline(quote.join(' '))}</blockquote>`);
      continue;
    }
    const listItem = /^([-*]|\d+\.)\s+(.+)$/.exec(trimmed);
    if (listItem) {
      const kind = listItem[1]!.endsWith('.') ? 'ol' : 'ul';
      if (list !== kind) {
        closeList();
        output.push(`<${kind}>`);
        list = kind;
      }
      const task = /^\[([ xX])\]\s+(.+)$/.exec(listItem[2]!);
      if (task) {
        const done = task[1]!.toLowerCase() === 'x' ? ' done' : '';
        output.push(`<li class="task${done}">${inline(task[2]!)}</li>`);
      } else {
        output.push(`<li>${inline(listItem[2]!)}</li>`);
      }
      index += 1;
      continue;
    }
    closeList();
    const paragraph: string[] = [trimmed];
    index += 1;
    while (index < lines.length) {
      const next = (lines[index] ?? '').trim();
      if (!next || isBlockStart(next)) break;
      paragraph.push(next);
      index += 1;
    }
    output.push(`<p>${inline(paragraph.join(' '))}</p>`);
  }
  closeList();
  return output.join('\n');
}

function isBlockStart(line: string) {
  return blockStart.test(line);
}

function isTableSeparator(line: string) {
  const trimmed = line.trim();
  return trimmed.startsWith('|') && trimmed.includes('-') && /^\|?[\s:|-]+\|?$/.test(trimmed);
}

function renderTable(lines: readonly string[], start: number, output: string[]) {
  const header = splitTableRow(lines[start] ?? '');
  const rows: string[][] = [];
  let index = start + 2;
  while (index < lines.length) {
    const line = (lines[index] ?? '').trim();
    if (!line.startsWith('|')) break;
    rows.push(splitTableRow(line));
    index += 1;
  }
  const head = header.map(cell => `<th>${inline(cell)}</th>`).join('');
  const body = rows.map(row => `<tr>${header.map((_, column) => `<td>${inline(row[column] ?? '')}</td>`).join('')}</tr>`).join('');
  output.push(`<div class="table-scroll"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`);
  return index;
}

function splitTableRow(line: string) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(cell => cell.trim());
}

function inline(text: string) {
  const code: string[] = [];
  let html = escapeHtml(text).replace(/`([^`]+)`/g, (_, value: string) => {
    code.push(value);
    return `\u0000${code.length - 1}\u0000`;
  });
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label: string, url: string) => {
    if (!/^https?:\/\//i.test(url)) return label;
    return `<a href="${escapeHtml(url)}" target="_blank" rel="noreferrer">${label}</a>`;
  });
  return html.replace(/\u0000(\d+)\u0000/g, (_, index: string) => `<code>${code[Number(index)] ?? ''}</code>`);
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}