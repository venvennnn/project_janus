const { test, expect } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');
const { PNG } = require('pngjs');
const fs = require('fs');
const path = require('path');

let pixelmatch;
test.beforeAll(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  pixelmatch = (await import('pixelmatch')).default;
});

const PROGRESS = [0, 0.2, 0.33, 0.45, 0.6, 0.7, 0.76, 0.85, 1];
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 1366, height: 768 },
];
const LIGHT_FILE = 'file:///home/ubuntu/.cursor/projects/workspace/uploads/janus-website-light_bbec.html';
const OUT = '/opt/cursor/artifacts/theme';

async function setStoryProgress(page, progress) {
  await page.evaluate(async (value) => {
    const story = document.getElementById('story');
    const max = Math.max(1, story.offsetHeight - window.innerHeight);
    window.scrollTo(0, story.offsetTop + max * value);
    if (window.__snapSP) window.__snapSP();
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, progress);
  await page.waitForTimeout(60);
}

function rgb(value) {
  const match = String(value).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!match) return null;
  return match.slice(1, 4).map(Number);
}

function close(a, b, slack = 8) {
  const left = rgb(a);
  const right = rgb(b);
  expect(left, a).toBeTruthy();
  expect(right, b).toBeTruthy();
  left.forEach((channel, index) => expect(Math.abs(channel - right[index])).toBeLessThanOrEqual(slack));
}

async function colours(page) {
  return page.evaluate(() => {
    const style = getComputedStyle(document.body);
    const link = document.querySelector('nav.top .links a');
    const button = document.querySelector('nav.top .nav-cta');
    const accent = document.querySelector('h1 span');
    return {
      background: style.backgroundColor,
      text: style.color,
      link: link ? getComputedStyle(link).color : '',
      buttonBg: button ? getComputedStyle(button).backgroundColor : '',
      buttonText: button ? getComputedStyle(button).color : '',
      accent: accent ? getComputedStyle(accent).color : '',
    };
  });
}

test('both themes match the light reference and keep the story', async ({ page, context }) => {
  test.setTimeout(240000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));

  for (const viewport of VIEWPORTS) {
    const label = `${viewport.width}x${viewport.height}`;
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
    await page.goto('/');
    await page.evaluate(() => localStorage.removeItem('janus-theme'));
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const dark = await colours(page);
    close(dark.background, 'rgb(5, 6, 8)');
    close(dark.text, 'rgb(255, 255, 255)');
    close(dark.buttonBg, 'rgb(255, 255, 255)');
    close(dark.buttonText, 'rgb(5, 6, 8)');

    const reference = await context.newPage();
    await reference.setViewportSize(viewport);
    await reference.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
    await reference.goto(LIGHT_FILE);
    await reference.evaluate(() => document.fonts.ready);

    for (const progress of PROGRESS) {
      const name = `${label}-p${String(progress).replace('.', '_')}`;
      await setStoryProgress(page, progress);
      const darkShot = await page.screenshot();
      fs.writeFileSync(path.join(OUT, `dark-${name}.png`), darkShot);
    }

    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
    await page.evaluate(() => localStorage.setItem('janus-theme', 'light'));
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const light = await colours(page);
    const referenceColours = await colours(reference);
    close(light.background, 'rgb(246, 247, 250)');
    close(light.text, 'rgb(11, 13, 18)');
    close(light.buttonBg, 'rgb(11, 13, 18)');
    close(light.buttonText, 'rgb(246, 247, 250)');
    close(light.background, referenceColours.background);
    close(light.text, referenceColours.text);
    close(light.accent, referenceColours.accent, 12);
    close(light.link, referenceColours.link, 12);

    for (const progress of PROGRESS) {
      const name = `${label}-p${String(progress).replace('.', '_')}`;
      await setStoryProgress(page, progress);
      await setStoryProgress(reference, progress);
      const appShot = await page.screenshot();
      const refShot = await reference.screenshot();
      fs.writeFileSync(path.join(OUT, `light-${name}.png`), appShot);
      fs.writeFileSync(path.join(OUT, `reference-${name}.png`), refShot);
      const app = PNG.sync.read(appShot);
      const ref = PNG.sync.read(refShot);
      const diff = new PNG({ width: app.width, height: app.height });
      const mismatched = pixelmatch(app.data, ref.data, diff.data, app.width, app.height, { threshold: 0.18 });
      fs.writeFileSync(path.join(OUT, `diff-${name}.png`), PNG.sync.write(diff));
      const ratio = mismatched / (app.width * app.height);
      expect(ratio, `${name} pixel mismatch ${ratio.toFixed(3)}`).toBeLessThan(0.22);
    }
    await reference.close();
  }

  expect(errors).toEqual([]);
});

test('toggling mid-scroll recolours without moving or reloading', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await page.goto('/');
  await setStoryProgress(page, 0.45);
  const before = await page.evaluate(() => ({ y: window.scrollY, theme: document.documentElement.getAttribute('data-theme') }));
  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  await page.waitForTimeout(300);
  const after = await page.evaluate(() => ({
    y: window.scrollY,
    theme: document.documentElement.getAttribute('data-theme'),
    background: getComputedStyle(document.body).backgroundColor,
    blend: getComputedStyle(document.querySelector('.logo i'), '::after').mixBlendMode,
  }));
  expect(after.y).toBe(before.y);
  expect(before.theme).toBe('dark');
  expect(after.theme).toBe('light');
  close(after.background, 'rgb(246, 247, 250)');
  expect(after.blend).toBe('multiply');
  expect(errors).toEqual([]);
});

test('stored light theme is the first paint', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('janus-theme', 'light');
    window.__first = [];
    const sample = () => {
      const root = document.documentElement;
      if (!root) return;
      window.__first.push(`${root.getAttribute('data-theme')}|${getComputedStyle(root).backgroundColor}`);
    };
    const start = () => {
      sample();
      new MutationObserver(sample).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      const watch = () => {
        sample();
        if (window.__first.length < 24) requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
    };
    if (document.documentElement) start();
    else document.addEventListener('DOMContentLoaded', start);
  });
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.goto('/', { waitUntil: 'load' });
  const samples = await page.evaluate(() => window.__first);
  const painted = samples.filter((sample) => /rgb\(\d/.test(sample));
  expect(painted.length, JSON.stringify(samples.slice(0, 8))).toBeGreaterThan(0);
  expect(painted.some((sample) => sample.startsWith('light|'))).toBeTruthy();
  expect(painted.some((sample) => sample.includes('rgb(5, 6, 8)'))).toBeFalsy();
});

test('body text and nav links meet WCAG AA in both themes', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const theme of ['dark', 'light']) {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
    await page.goto('/');
    await page.evaluate((value) => localStorage.setItem('janus-theme', value), theme);
    await page.reload();
    const results = await new AxeBuilder({ page })
      .include('nav.top .links')
      .include('.lead')
      .options({ runOnly: ['color-contrast'] })
      .analyze();
    expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
  }
});

test('flags keep their real colours in both themes', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('janus-theme', 'light'));
  await page.goto('/');
  await setStoryProgress(page, 0.85);
  const fills = await page.evaluate(() => [...document.querySelectorAll('.otm svg [fill], .m-people svg [fill]')].map((node) => node.getAttribute('fill')));
  expect(fills).toEqual(expect.arrayContaining(['#CC0001', '#010066', '#FFCC00', '#fff', '#FF9933', '#138808']));
  const strokes = await page.evaluate(() => [...document.querySelectorAll('.otm svg [stroke], .m-people svg [stroke]')].map((node) => node.getAttribute('stroke')));
  expect(strokes).toContain('#000080');
});

test('reduced motion still freezes the story in both themes', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const theme of ['dark', 'light']) {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
    await page.goto('/');
    await page.evaluate((value) => localStorage.setItem('janus-theme', value), theme);
    await page.reload();
    const animation = await page.evaluate(() => getComputedStyle(document.querySelector('.mqt')).animationName);
    expect(animation).toBe('none');
    await setStoryProgress(page, 0.45);
    const first = await page.evaluate(() => document.getElementById('stack').style.transform);
    await page.waitForTimeout(250);
    const second = await page.evaluate(() => document.getElementById('stack').style.transform);
    expect(second).toBe(first);
    expect(first).not.toBe('');
  }
});

test('system theme applies until the visitor chooses', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await page.goto('/');
  await page.waitForFunction(() => window.__janusRedraw);
  await expect.poll(() => page.evaluate(() => document.documentElement.getAttribute('data-theme'))).toBe('light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(() => page.evaluate(() => document.documentElement.getAttribute('data-theme'))).toBe('dark');
  await page.evaluate(() => localStorage.setItem('janus-theme', 'light'));
  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForTimeout(100);
  expect(await page.evaluate(() => document.documentElement.getAttribute('data-theme'))).toBe('light');
});
