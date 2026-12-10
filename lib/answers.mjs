import { clean, inline, plain } from './markdown.mjs';

const heading = /^## (\S+) \(score: (-?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?)\)[ \t]*$/;

function unquote(text) {
  const value = text.trim();
  const quoted = /^(["'])(.*)\1$/.exec(value);
  return quoted ? quoted[2] : value;
}

function tidy(text) {
  return clean(text).replace(/\s+/g, ' ').trim();
}

export function title(lines) {
  let at = 0;
  while (at < lines.length && lines[at].trim() === '') at++;
  if (lines[at]?.trim() === '---') {
    for (let i = at + 1; i < lines.length && lines[i].trim() !== '---'; i++) {
      const found = /^title:(.*)$/.exec(lines[i]);
      if (found) return tidy(unquote(found[1]));
    }
  }
  const first = lines.find((line) => /^# \S/.test(line));
  return first ? tidy(plain(inline(first.slice(2)))) : '';
}

function where(address) {
  try {
    const url = new URL(address);
    return /^https?:$/.test(url.protocol) ? url.pathname : undefined;
  } catch {
    return undefined;
  }
}

export function answers(body) {
  const lines = String(body).replace(/\r\n?/g, '\n').split('\n');
  let at = 0;
  while (at < lines.length && lines[at].trim() === '') at++;
  if (lines[at]?.trim() !== '# Search results') return undefined;
  const found = [];
  let current;
  for (const line of lines.slice(at + 1)) {
    const hit = heading.exec(line);
    if (hit) {
      current = { address: hit[1], score: Number(hit[2]), lines: [] };
      found.push(current);
    } else current?.lines.push(line);
  }
  return found.flatMap(({ address, score, lines: content }) => {
    const path = where(address);
    if (path === undefined || !Number.isFinite(score)) return [];
    return [{ path, score, title: title(content) }];
  });
}

export function usable(list) {
  if (!Array.isArray(list)) return undefined;
  return list.filter(
    (hit) =>
      typeof hit?.path === 'string' &&
      hit.path.startsWith('/') &&
      Number.isFinite(hit.score) &&
      typeof hit.title === 'string'
  );
}
