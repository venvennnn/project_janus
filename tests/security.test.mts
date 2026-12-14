import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const roots = ['.next/static', 'public/app'];

test('the client bundle does not contain an API key', () => {
  // A key is "sk-" plus a token. CSS properties such as mask-image contain those letters with no token after them.
  const key = /(?:^|[^A-Za-z])sk-[A-Za-z0-9]{10,}/;
  const hits = [];
  for (const root of roots) {
    walk(root, (file) => {
      if (!/\.(js|css|html|json|map)$/.test(file)) return;
      const text = readFileSync(file, 'utf8');
      if (key.test(text)) hits.push(file);
    });
  }
  assert.deepEqual(hits, []);
});

function walk(dir, visit) {
  for (const name of readdirSync(dir)) {
    const file = join(dir, name);
    if (statSync(file).isDirectory()) walk(file, visit);
    else visit(file);
  }
}
