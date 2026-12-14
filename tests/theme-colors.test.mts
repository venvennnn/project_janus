import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const root = new URL('..', import.meta.url).pathname;
const skip = new Set([
  join(root, 'app/tokens.css'),
  join(root, 'components/marks.tsx'),
  join(root, 'app/opengraph-image.tsx'),
]);

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(tsx?|css)$/.test(name) ? [path] : [];
  });
}

const targets = [
  ...files(join(root, 'app')).filter((path) => !path.includes(`${join('app', 'api')}`)),
  ...files(join(root, 'components')),
].filter((path) => !skip.has(path));

const hex = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/g;
const rgb = /rgba?\(\s*(?!var\()[0-9.]/g;

test('landing page colours live in the token file or the flag SVGs', () => {
  const hits: string[] = [];
  for (const path of targets) {
    const lines = readFileSync(path, 'utf8').split('\n');
    lines.forEach((line, index) => {
      const masked = line.includes('mask-image') && !/#(?:[0-9a-fA-F]{3,8})\b/.test(line.replaceAll('#000', ''));
      const hexHits = masked ? [] : [...line.matchAll(hex)].map((match) => match[0]);
      const rgbHits = [...line.matchAll(rgb)].map((match) => match[0]);
      if (hexHits.length || rgbHits.length) hits.push(`${path}:${index + 1} ${hexHits.concat(rgbHits).join(' ')}`);
    });
  }
  assert.deepEqual(hits, []);
});
