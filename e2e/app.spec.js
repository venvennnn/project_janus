const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');
const { mkdir } = require('node:fs/promises');

const REFERENCE = '/home/ubuntu/.cursor/projects/workspace/uploads/janus-app-design_54a3.html';
const SAMPLE = 'public/engine/samples/german_credit/german_credit.csv';
const SHOTS = '/opt/cursor/artifacts';
const SIZES = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
];

test.beforeAll(async () => {
  await mkdir(SHOTS, { recursive: true });
});

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  page.on('pageerror', (error) => {
    console.log('PAGE', String(error));
  });
});

test('every step matches the reference shell at both sizes', async ({ page }) => {
  test.setTimeout(600000);
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(String(error)));
  for (const size of SIZES) {
    await page.setViewportSize(size);
    for (let step = 0; step < 7; step += 1) {
      await page.goto('file://' + REFERENCE + '#' + step);
      await page.locator('.page.on h1').waitFor();
      await page.screenshot({ path: SHOTS + '/reference-step' + step + '-' + size.width + 'x' + size.height + '.png' });
    }
  }

  await page.setViewportSize(SIZES[0]);
  await page.goto('/app');
  await expect(page.locator('#agent-state')).toHaveText('off');
  await expect(page.locator('.page.on h1')).toHaveText('Crash-test your decision data');
  await expect(page.locator('#primary')).toHaveText('Load file →');
  await expect(page.locator('#dsChip')).toBeHidden();
  const referenceRail = await railWidth(page, 'file://' + REFERENCE + '#0');
  await page.goto('/app');
  const appRail = await page.locator('.rail').evaluate((node) => Math.round(node.getBoundingClientRect().width));
  expect(appRail).toBe(referenceRail);
  expect(appRail).toBe(272);
  await expect(page.locator('#steps .st')).toHaveCount(7);
  await page.screenshot({ path: SHOTS + '/app-step0-1440x900.png' });

  await page.setViewportSize(SIZES[1]);
  await page.screenshot({ path: SHOTS + '/app-step0-1024x768.png' });
  const stacked = await page.locator('.grid2').evaluate((node) => getComputedStyle(node).gridTemplateColumns);
  expect(stacked.split(' ').length).toBe(1);
  await page.setViewportSize(SIZES[0]);

  await page.locator('#try-sample').click();
  await expect(page.locator('#row-count')).toHaveText('1000', { timeout: 180000 });
  await expect(page.locator('#col-count')).toHaveText('21');
  await expect(page.locator('#dsChip')).toContainText('german_credit.csv');
  await expect(page.locator('#dsChip')).toContainText('1000 × 21');
  await page.screenshot({ path: SHOTS + '/app-step1-1440x900.png' });

  await page.locator('#primary').click();
  await expect(page.locator('#draft-title')).toContainText('drafted 21', { timeout: 60000 });
  await expect(page.locator('#draft-title')).toContainText('heuristic');
  await expect(page.locator('#clist .li')).toHaveCount(21);
  await page.screenshot({ path: SHOTS + '/app-step2-1440x900.png' });
  await assertNoClip(page);

  for (const name of ['personal_status_sex', 'age', 'foreign_worker', 'class']) {
    await page.locator('#clist .li').filter({ has: page.locator('.nm', { hasText: new RegExp('^' + name + '$') }) }).click();
  }
  await expect(page.locator('#primary')).toBeEnabled();
  await page.locator('#primary').click();
  await expect(page.getByTestId('suggested-target')).toHaveText('class', { timeout: 30000 });
  await expect(page.getByTestId('suggested-positive')).toContainText('1');
  await page.screenshot({ path: SHOTS + '/app-step3-1440x900.png' });

  await expect(page.locator('#auc-list .mono').first()).toContainText(/\d/, { timeout: 180000 });
  await expect(page.locator('#dpanel')).toContainText('Not your production model');
  await page.locator('#auc-list .mdl').first().click();
  await expect(page.locator('#threshold')).toBeEnabled();
  await page.screenshot({ path: SHOTS + '/app-step3-trained-1440x900.png' });
  await page.locator('#primary').click();

  await expect(page.locator('#hgrid .hy').first()).toBeVisible({ timeout: 60000 });
  await expect(page.locator('#note')).toHaveText('Baseline battery always runs in addition.');
  await expect(page.locator('#primary')).toHaveText('Run crash test →');
  await expect(page.locator('.fams, #fams')).toContainText('Planner + critic');
  await page.screenshot({ path: SHOTS + '/app-step4-1440x900.png' });

  await page.locator('#primary').click();
  await expect(page.locator('.page.on h1')).toHaveText(/Crash test running|Crash-test report/, { timeout: 180000 });
  if ((await page.locator('.page.on h1').textContent()) === 'Crash-test report') {
    await page.locator('#steps .st').nth(5).click();
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.locator('#run-meta')).toContainText('seed');
  await expect(page.locator('#runs .chip').first()).toHaveText('Gameability');
  await page.screenshot({ path: SHOTS + '/app-step5-1440x900.png' });
  await page.locator('#steps .st').nth(6).click();
  await expect(page.locator('#verdicts .n').first()).toContainText(/\d/, { timeout: 480000 });
  await expect(page.locator('#verdicts .vc')).toHaveCount(4);
  const numbers = await page.locator('#verdicts .n').allTextContents();
  expect(numbers.some((value) => /\d/.test(value))).toBe(true);
  await page.screenshot({ path: SHOTS + '/app-step6-1440x900.png' });

  await page.setViewportSize(SIZES[1]);
  for (let step = 0; step <= 6; step += 1) {
    await page.locator('#steps .st').nth(step).click();
    await expect(page.locator('.page.on')).toHaveAttribute('data-s', String(step));
    await page.screenshot({ path: SHOTS + '/app-step' + step + '-1024x768.png' });
    await assertNoClip(page);
  }
  expect(pageErrors).toEqual([]);
});

test('a renamed German Credit file is drafted by the mocked agent and can be overridden', async ({ page }) => {
  const sample = readFileSync(SAMPLE, 'utf8');
  const [header, first, ...rest] = sample.trim().split('\n');
  const original = header.split(',');
  const names = original.map((name, index) => (name === 'class' ? 'outcome' : 'c' + (index + 1)));
  const csv = [names.join(','), first, ...rest].join('\n');
  const posted = [];
  await page.route('**/api/agent/health', (route) => route.fulfill({
    json: { agent: 'chatgpt', status: 'connected' },
  }));
  await page.route('**/api/agent/schema', async (route) => {
    posted.push(route.request().postData() || '');
    await route.fulfill({ json: recordedSchema(names) });
  });
  await page.route('**/api/agent/target', (route) => route.fulfill({ json: recordedTarget() }));

  await page.setViewportSize(SIZES[0]);
  await page.goto('/app');
  await expect(page.locator('#agent-state')).toHaveText('connected');
  await page.locator('#file').setInputFiles({
    name: 'renamed.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(csv),
  });
  await expect(page.locator('#row-count')).toHaveText('1000', { timeout: 180000 });
  await page.locator('#primary').click();
  await expect(page.locator('#draft-title')).toContainText('ChatGPT drafted 21', { timeout: 60000 });
  await expect(page.locator('#legend')).toContainText('Protected');
  const bands = await page.locator('#clist .conf').allTextContents();
  expect(bands).toHaveLength(21);
  expect(bands.every((band) => ['HIGH', 'MED', 'LOW'].includes(band))).toBe(true);
  expect(posted.length).toBeGreaterThan(0);
  expect(posted[0].length).toBeLessThan(48000);
  expect(posted[0].includes(first)).toBe(false);
  expect(posted[0].includes('"rows"')).toBe(false);

  await page.locator('#clist .li').filter({ has: page.locator('.nm', { hasText: /^c1$/ }) }).click();
  await page.locator('#cdet .seg button').filter({ hasText: 'Actionable' }).click();
  await expect(page.locator('#cdet')).toContainText('changed by you');
  const description = page.locator('#cdet textarea').first();
  await description.fill('Overridden by the reviewer.');
  await description.blur();
  await expect(page.locator('#cdet')).toContainText('changed by you');

  for (const name of ['c1', 'c9', 'c13', 'c20', 'outcome']) {
    await page.locator('#clist .li').filter({ has: page.locator('.nm', { hasText: new RegExp('^' + name + '$') }) }).click();
  }
  await page.locator('#primary').click();
  await expect(page.getByTestId('suggested-target')).toHaveText('outcome');
  await expect(page.getByTestId('suggested-positive')).toContainText('1');
  await page.getByRole('button', { name: 'Change' }).click();
  await page.locator('#target-seg button').filter({ hasText: /^c2$/ }).click();
  await expect(page.getByTestId('suggested-target')).toHaveText('c2');
  await assertNoClip(page);
});

test('live ChatGPT draft is skipped without an API key', async ({ page }) => {
  test.skip(!process.env.OPENAI_API_KEY || !process.env.OPENAI_MODEL, 'OPENAI_API_KEY is not set');
  await page.goto('/app');
  await expect(page.locator('#agent-state')).toHaveText('connected');
  await page.locator('#try-sample').click();
  await expect(page.locator('#row-count')).toHaveText('1000', { timeout: 180000 });
  await page.locator('#primary').click();
  await expect(page.locator('#draft-title')).toContainText('ChatGPT drafted 21', { timeout: 120000 });
  await page.locator('#clist .li').filter({ has: page.locator('.nm', { hasText: /^class$/ }) }).click();
  for (const name of ['personal_status_sex', 'age', 'foreign_worker', 'class']) {
    await page.locator('#clist .li').filter({ has: page.locator('.nm', { hasText: new RegExp('^' + name + '$') }) }).click();
    await expect(page.locator('#cdet .seg button.on')).toHaveText(/Protected|Target/);
  }
  await page.locator('#primary').click();
  await expect(page.getByTestId('suggested-target')).toHaveText('class');
  await expect(page.getByTestId('suggested-positive')).toContainText('1');
});

async function railWidth(page, url) {
  await page.goto(url);
  return page.locator('.rail').evaluate((node) => Math.round(node.getBoundingClientRect().width));
}

async function assertNoClip(page) {
  const clipped = await page.evaluate(() => [...document.querySelectorAll('input, textarea, select')].filter((el) => {
    if (el.type === 'hidden' || el.type === 'file' || el.type === 'range') return false;
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    if (!el.getClientRects().length) return false;
    return el.scrollWidth > el.clientWidth + 1;
  }).map((el) => (el.id || el.className || el.tagName) + ':' + (el.value || '').slice(0, 40)));
  expect(clipped).toEqual([]);
}

function recordedSchema(names) {
  const protectedNames = new Set(['c9', 'c13', 'c20']);
  return {
    task: 'schema',
    model: 'recorded',
    usage: { input_tokens: 80, output_tokens: 40, latency_ms: 5, cached: true },
    data: {
      summary: 'Drafted the renamed columns and flagged protected traits.',
      columns: names.map((name) => ({
        name,
        description: 'Inferred description for ' + name,
        codes: name === 'outcome'
          ? [{ code: '1', meaning: 'good', source: 'inferred' }, { code: '2', meaning: 'bad', source: 'inferred' }]
          : [],
        role: name === 'outcome' ? 'target' : protectedNames.has(name) ? 'protected' : name === 'c2' ? 'actionable' : 'immutable',
        direction: name === 'c2' ? 'down' : 'none',
        effort: name === 'c2' ? 'medium' : 'none',
        confidence: 'high',
        why: 'Inferred from the column profile.',
      })),
    },
  };
}

function recordedTarget() {
  return {
    task: 'target',
    model: 'recorded',
    usage: { input_tokens: 40, output_tokens: 20, latency_ms: 4, cached: true },
    data: {
      target_column: 'outcome',
      positive_class: '1',
      positive_label: 'good',
      reason: 'The outcome column is the only label.',
      candidates: [
        { column: 'outcome', reason: 'It is the label.' },
        { column: 'c1', reason: 'It has a handful of codes.' },
        { column: 'c5', reason: 'It is a wide amount.' },
      ],
      score_columns: [],
      problem_type: 'binary',
      binarise_note: '',
    },
  };
}
