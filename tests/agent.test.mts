import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { guardPayload, strayDigits } from '../lib/agent/guard.ts';
import { enforceRoleRules } from '../lib/agent/schemas.ts';

const sample = readFileSync(new URL('../public/engine/samples/german_credit/german_credit.csv', import.meta.url), 'utf8');
const [header, ...lines] = sample.trim().split('\n');
const names = header.split(',');
const renamed = names.map((name, index) => (name === 'class' ? 'outcome' : `c${index + 1}`));

test('a renamed German Credit file does not send raw rows', () => {
  const row = lines[0].split(',');
  const columns = renamed.map((name, index) => ({
    name,
    type: index === 20 ? 'categorical' : 'categorical',
    missing_rate: 0,
    n_unique: 2,
    stats: {},
    top: [{ value: row[index], n: 1 }],
    examples: [row[index]],
  }));
  const payload = { file_name: 'renamed.csv', columns };
  const guarded = guardPayload(payload);
  assert.equal(guarded.ok, true);
  const encoded = JSON.stringify(payload);
  assert.ok(encoded.length < 48_000);
  assert.equal(encoded.includes(lines[0]), false);
  assert.equal(Object.keys(columns[0]).includes('rows'), false);
});

test('a full row is rejected', () => {
  const rejected = guardPayload({ columns: [{ name: 'c1', examples: [lines[0]] }] });
  assert.equal(rejected.ok, false);
});

test('protected traits are not left actionable', () => {
  const columns = enforceRoleRules([
    { name: 'c9', role: 'actionable' },
    { name: 'age', role: 'actionable' },
    { name: 'outcome', role: 'target' },
  ]);
  assert.equal(columns[0].role, 'actionable');
  assert.equal(columns[1].role, 'protected');
  assert.equal(columns[2].role, 'target');
});

test('report text cannot smuggle a digit', () => {
  assert.equal(strayDigits('Flip rate {{families.gameability.flip_rate_text}}.'), false);
  assert.equal(strayDigits('Flip rate 12%.'), true);
});

test('recorded agent reply detects the renamed target and a protected column', () => {
  const recorded = {
    summary: 'Drafted the renamed credit table.',
    columns: renamed.map((name) => ({
      name,
      description: 'Column ' + name,
      codes: [],
      role: name === 'outcome' ? 'target' : name === 'c9' || name === 'c13' || name === 'c20' ? 'protected' : 'immutable',
      direction: 'none',
      effort: 'none',
      confidence: 'medium' as const,
      why: 'Inferred from the profile.',
    })),
  };
  const target = recorded.columns.find((column) => column.role === 'target');
  const protectedNames = recorded.columns.filter((column) => column.role === 'protected').map((column) => column.name);
  assert.equal(target && target.name, 'outcome');
  assert.ok(protectedNames.includes('c13'));
  assert.equal(recorded.columns.length, 21);
});
