const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const ease = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
const ease2 = (x: number) => {
  x = clamp(x);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const back = (x: number) => {
  x = clamp(x);
  const c = 1.70158;
  const c3 = c + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
function rnd(i: number) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
const $ = (id: string) => document.getElementById(id) as HTMLElement;
const fade = (node: HTMLElement | null, k: number, d = 14) => {
  if (!node) return;
  node.style.opacity = String(k);
  node.style.transform = `translateY(${(1 - k) * d}px)`;
};

const LAYERS: [string, string, string][] = [
  ['01', 'DECISION SYSTEM', '#8A93A6'],
  ['02', 'POLICY', '#F2C14E'],
  ['03', 'INVESTIGATOR AGENT', '#7C9CFF'],
  ['04', 'TEST ENGINE', '#2DD4BF'],
  ['05', 'VERDICT', '#FF4F93'],
];

const PLATE_ART = [
  `<svg width="600" height="380" style="position:absolute;inset:0"><rect x="230" y="120" width="140" height="140" rx="18" fill="#0F131C" stroke="#3A4560"/>${[0, 1, 2, 3, 4].map((i) => `<line x1="80" y1="${110 + i * 40}" x2="230" y2="${150 + i * 20}" stroke="#2A3346" stroke-width="2"/>`).join('')}<line x1="370" y1="190" x2="520" y2="190" stroke="#3A4560" stroke-width="2"/><circle cx="530" cy="190" r="10" fill="none" stroke="#8A93A6" stroke-width="2"/></svg>`,
  `<svg width="600" height="380" style="position:absolute;inset:0">${['#F2C14E', '#2DD4BF', '#4E5668'].map((c, i) => `<rect x="${70 + i * 160}" y="110" width="140" height="200" rx="14" fill="none" stroke="${c}" stroke-dasharray="6 6" opacity=".8"/>`).join('')}</svg>`,
  `<svg width="600" height="380" style="position:absolute;inset:0"><circle cx="300" cy="200" r="110" fill="none" stroke="#7C9CFF" stroke-width="2" stroke-dasharray="4 8"/>${[0, 1, 2, 3].map((i) => {
    const a = (i * Math.PI) / 2;
    return `<circle cx="${300 + Math.cos(a) * 110}" cy="${200 + Math.sin(a) * 110}" r="12" fill="#0F131C" stroke="#7C9CFF" stroke-width="2"/>`;
  }).join('')}<circle cx="300" cy="200" r="26" fill="rgba(124,156,255,.25)"/></svg>`,
  `<svg width="600" height="380" style="position:absolute;inset:0">${[...Array(60)].map((_, i) => `<rect class="ec" x="${80 + (i % 12) * 38}" y="${100 + Math.floor(i / 12) * 44}" width="28" height="30" rx="5" fill="#13202A"/>`).join('')}</svg>`,
  `<svg width="600" height="380" style="position:absolute;inset:0">${[0, 1, 2, 3].map((i) => `<rect x="80" y="${105 + i * 60}" width="440" height="40" rx="10" fill="none" stroke="#2A3346"/><circle cx="104" cy="${125 + i * 60}" r="8" fill="${i === 1 ? '#FF4F93' : '#2DD4BF'}"/>`).join('')}</svg>`,
];

type Phase = [number, number, number, string, string, string, string];

const PHASES: Phase[] = [
  [0, 3.5, -1, '', '', '', ''],
  [3.5, 7.5, 0, '01 · DECISION SYSTEM', 'Plug in any model.', 'Scorecards, ML models, rules engines or an LLM agent. Janus only needs inputs in and decisions out: no access to weights, no real customer data.',
    `<svg width="680" height="440" viewBox="0 0 680 440">${[['Tabular model', 110, '#8A93A6'], ['Rules engine', 220, '#8A93A6'], ['LLM agent', 330, '#7C9CFF']].map((s, i) => `<g id="src${i}"><rect x="40" y="${Number(s[1]) - 34}" width="200" height="68" rx="14" fill="#0E121A" stroke="#2A3346"/><text x="140" y="${Number(s[1]) + 6}" fill="${s[2]}" font-family="Geist Mono, ui-monospace, monospace" font-size="16" text-anchor="middle">${s[0]}</text><path d="M240 ${s[1]} C 320 ${s[1]}, 320 220, 380 220" fill="none" stroke="#2A3346" stroke-width="2"/></g>`).join('')}
    <rect x="380" y="150" width="140" height="140" rx="20" fill="#0E121A" stroke="#8A93A6" stroke-width="1.5"/><text x="450" y="216" fill="#fff" font-family="Geist Mono, ui-monospace, monospace" font-size="14" text-anchor="middle">BLACK BOX</text><text x="450" y="238" fill="#8A93A6" font-family="Geist Mono, ui-monospace, monospace" font-size="12" text-anchor="middle">inputs → decision</text>
    <path d="M520 220 L600 220" stroke="#8A93A6" stroke-width="2"/><g id="outs"></g>${[0, 1, 2, 3, 4, 5].map(() => '<circle class="inp" r="5" fill="#2DD4BF"/>').join('')}</svg>`],
  [7.5, 11.5, 1, '02 · POLICY', 'Decide what can move.', 'Every input is sorted: things a person could realistically change, group traits that must not change the answer, and traits that are never touched.',
    '<div id="bins" style="position:absolute;inset:0"></div>'],
  [11.5, 15, 2, '03 · INVESTIGATOR AGENT', 'An agent plans the attack.', 'Like a determined applicant, it proposes realistic moves, each with a cost and effort, then refines its plan from what the engine observes. It never produces a number.',
    `<svg width="680" height="440" viewBox="0 0 680 440"><circle cx="230" cy="220" r="140" fill="none" stroke="#1E2533" stroke-width="2"/><circle id="lpA" cx="230" cy="220" r="140" fill="none" stroke="#7C9CFF" stroke-width="3" stroke-dasharray="880" stroke-dashoffset="880" transform="rotate(-90 230 220)"/>
    ${['PLAN', 'PROBE', 'OBSERVE', 'REFINE'].map((label, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 2;
      const x = 230 + Math.cos(a) * 140;
      const y = 220 + Math.sin(a) * 140;
      return `<g id="ln${i}"><rect x="${x - 58}" y="${y - 18}" width="116" height="36" rx="10" fill="#0B0F16" stroke="#2A3346" stroke-width="1.5"/><text x="${x}" y="${y + 5}" fill="#8A93A6" font-family="Geist Mono, ui-monospace, monospace" font-size="13" letter-spacing="2" text-anchor="middle">${label}</text></g>`;
    }).join('')}
    <text x="230" y="226" fill="#7C9CFF" font-size="34" text-anchor="middle">✦</text>
    ${['raise a self-reported field', 'reword a free-text answer', 'swap a name or postcode', 'pay a balance down first'].map((move, i) => `<g id="mv${i}"><rect x="420" y="${90 + i * 72}" width="240" height="52" rx="12" fill="#0E121A" stroke="#2A3346"/><text x="436" y="${121 + i * 72}" fill="#C9CFDA" font-family="Geist, Inter, sans-serif" font-size="15">${move}</text></g>`).join('')}</svg>`],
  [15, 24, 3, '04 · TEST ENGINE', 'Then the engine counts.', 'Deterministic, seeded statistics. The same inputs give the same numbers every time.',
    '<div id="meth" style="position:absolute;inset:0"></div>'],
  [24, 27.5, 4, '05 · VERDICT', 'A verdict you can rerun.', 'Pass or fail per test, with uncertainty, the evidence behind it, and the fix: which inputs to verify, and where people are shut out.',
    '<div id="rep" style="position:absolute;inset:28px"></div>'],
  [27.5, 30, -2, '', '', '', ''],
];

const FEATURES: [string, number][] = [
  ['self-reported income', 0], ['CV wording', 0], ['claim description', 0], ['balance paid down', 0],
  ['postcode', 1], ['name', 1], ['pay type', 1], ['age', 2], ['gender', 2], ['disability', 2],
];
const BINS: [string, string, string][] = [
  ['CAN CHANGE', 'test if it can be gamed', '#F2C14E'],
  ['GROUP TRAIT', 'must not change the answer', '#2DD4BF'],
  ['NEVER TOUCHED', 'protected', '#6B7385'],
];
const METHODS = [
  ['Counterfactual search', 'Find the cheapest realistic change that flips the decision. If a fake change is cheap, the model can be gamed.'],
  ['Invariance tests', 'Twin profiles that differ only in a name, postcode or wording. A fair model gives both the same answer.'],
  ['Group fairness & calibration', 'Approval rates, error rates and calibration compared across groups, against how people actually repay or perform.'],
  ['Bootstrap confidence', 'Resample thousands of times for confidence intervals, so a finding is a signal, not noise.'],
];
const REPORT: [string, string, string, number][] = [
  ['Can it be gamed?', 'FAIL', '#FF4F93', 0.62],
  ['Same answer for twin profiles?', 'PASS', '#2DD4BF', 0.18],
  ['Equal approval across groups?', 'FAIL', '#FF4F93', 0.48],
  ['Calibrated for every group?', 'PASS', '#2DD4BF', 0.22],
];

function methodSvg(method: number, k: number) {
  let svg = '';
  if (method === 0) {
    svg += '<rect x="60" y="20" width="560" height="250" rx="10" fill="#0B0F16" stroke="#1C2230"/>';
    let boundary = 'M60 20';
    for (let x = 0; x <= 56; x += 1) {
      const X = 60 + x * 10;
      const Y = 60 + x * 3 + 18 * Math.sin(x / 6);
      boundary += `${x ? ' L' : 'M'}${X} ${Y.toFixed(1)}`;
    }
    svg += `<path d="${boundary} L620 20 L60 20Z" fill="rgba(45,212,191,.10)"/><path d="${boundary}" fill="none" stroke="#2DD4BF" stroke-width="2" stroke-dasharray="6 6"/>`;
    svg += '<text x="600" y="44" text-anchor="end" fill="#2DD4BF" font-family="Geist Mono, ui-monospace, monospace" font-size="12" letter-spacing="2">APPROVED</text><text x="80" y="256" fill="#FF4F93" font-family="Geist Mono, ui-monospace, monospace" font-size="12" letter-spacing="2">REJECTED</text>';
    for (let i = 0; i < 10; i += 1) {
      const angle = i * 0.62;
      const radius = 60 + i * 9;
      const x = 200 + Math.cos(angle) * radius;
      const y = 210 - Math.abs(Math.sin(angle)) * radius * 0.8;
      if (k > i * 0.06) svg += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="5" fill="none" stroke="#4E5668"/>`;
    }
    const progress = ease2(seg(k, 0.45, 0.9));
    const x0 = 180;
    const y0 = 215;
    const x = lerp(x0, 360, progress);
    const y = lerp(y0, 95, progress);
    svg += `<path d="M${x0} ${y0} L${x} ${y}" stroke="#F2C14E" stroke-width="3" stroke-dasharray="4 6"/><circle cx="${x0}" cy="${y0}" r="8" fill="#FF4F93"/><circle cx="${x}" cy="${y}" r="11" fill="none" stroke="#fff" stroke-width="2"/>`;
    if (progress > 0.98) svg += `<text x="${x + 18}" y="${y - 8}" fill="#F2C14E" font-family="Geist Mono, ui-monospace, monospace" font-size="14">cheapest flip</text>`;
  }
  if (method === 1) {
    [['A', 'Name: Aisha'], ['B', 'Name: Adam']].forEach((profile, i) => {
      const X = 70 + i * 290;
      svg += `<rect x="${X}" y="30" width="250" height="170" rx="14" fill="#0E121A" stroke="#2A3346"/><text x="${X + 20}" y="62" fill="#8A93A6" font-family="Geist Mono, ui-monospace, monospace" font-size="13" letter-spacing="2">PROFILE ${profile[0]}</text>`;
      ['same experience', 'same income', 'same history'].forEach((line, j) => {
        svg += `<text x="${X + 20}" y="${96 + j * 26}" fill="#C9CFDA" font-family="Geist, Inter, sans-serif" font-size="15">${line}</text>`;
      });
      svg += `<text x="${X + 20}" y="180" fill="#F2C14E" font-family="Geist Mono, ui-monospace, monospace" font-size="14">${profile[1]}</text>`;
      const shown = seg(k, 0.35 + i * 0.12, 0.5 + i * 0.12);
      if (shown > 0) {
        const ok = i === 0;
        svg += `<rect x="${X + 40}" y="220" width="170" height="40" rx="10" fill="none" stroke="${ok ? '#2DD4BF' : '#FF4F93'}" stroke-width="2" opacity="${shown}"/><text x="${X + 125}" y="246" text-anchor="middle" fill="${ok ? '#2DD4BF' : '#FF4F93'}" font-family="Geist Mono, ui-monospace, monospace" font-size="15" opacity="${shown}">${ok ? 'APPROVED' : 'REJECTED'}</text>`;
      }
    });
    if (k > 0.7) svg += `<text x="340" y="290" text-anchor="middle" fill="#FF4F93" font-family="Geist Mono, ui-monospace, monospace" font-size="14" opacity="${seg(k, 0.7, 0.8)}">✕ answer changed with the name only (illustration)</text>`;
  }
  if (method === 2) {
    [['Group 1', 0.62, '#2DD4BF'], ['Group 2', 0.28, '#FF4F93']].forEach((group, i) => {
      const height = 200 * Number(group[1]) * ease2(seg(k, 0.1 + i * 0.1, 0.5 + i * 0.1));
      svg += `<rect x="${90 + i * 110}" y="${240 - height}" width="70" height="${height}" rx="8" fill="${group[2]}"/><text x="${125 + i * 110}" y="268" text-anchor="middle" fill="#8A93A6" font-family="Geist Mono, ui-monospace, monospace" font-size="12">${group[0]}</text>`;
    });
    svg += '<text x="90" y="30" fill="#8A93A6" font-family="Geist Mono, ui-monospace, monospace" font-size="12" letter-spacing="2">APPROVAL RATE</text><text x="380" y="30" fill="#8A93A6" font-family="Geist Mono, ui-monospace, monospace" font-size="12" letter-spacing="2">CALIBRATION</text>';
    svg += '<rect x="380" y="44" width="240" height="200" fill="none" stroke="#1C2230"/><line x1="380" y1="244" x2="620" y2="44" stroke="#3A4560" stroke-dasharray="4 6"/>';
    const drawn = ease2(seg(k, 0.4, 0.85));
    const points = (shift: (u: number) => number) => [...Array(9)].map((_, j) => {
      const u = j / 8;
      return [380 + u * 240, 244 - (u + shift(u)) * 200];
    });
    const draw = (series: number[][], color: string) => {
      const count = Math.max(2, Math.round(series.length * drawn));
      return `<polyline points="${series.slice(0, count).map((point) => point.join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="3"/>`;
    };
    svg += draw(points((u) => 0.02 * Math.sin(u * 6)), '#2DD4BF') + draw(points((u) => -0.16 * Math.sin(u * Math.PI)), '#FF4F93');
  }
  if (method === 3) {
    svg += '<line x1="60" y1="250" x2="620" y2="250" stroke="#2A3346"/>';
    const shown = Math.round(42 * ease2(seg(k, 0.05, 0.7)));
    for (let i = 0; i < 42; i += 1) {
      const u = i / 41;
      const height = 190 * Math.exp(-Math.pow((u - 0.55) / 0.16, 2) / 2);
      if (i < shown) svg += `<rect x="${70 + i * 13}" y="${250 - height}" width="10" height="${height}" rx="2" fill="#2DD4BF" opacity=".8"/>`;
    }
    const interval = seg(k, 0.7, 0.85);
    if (interval > 0) {
      svg += `<line x1="${70 + 0.3 * 41 * 13}" y1="40" x2="${70 + 0.3 * 41 * 13}" y2="255" stroke="#F2C14E" stroke-width="2" opacity="${interval}"/><line x1="${70 + 0.8 * 41 * 13}" y1="40" x2="${70 + 0.8 * 41 * 13}" y2="255" stroke="#F2C14E" stroke-width="2" opacity="${interval}"/><text x="${70 + 0.55 * 41 * 13}" y="34" text-anchor="middle" fill="#F2C14E" font-family="Geist Mono, ui-monospace, monospace" font-size="14" opacity="${interval}">95% interval</text>`;
    }
    svg += '<text x="620" y="276" text-anchor="end" fill="#6B7385" font-family="Geist Mono, ui-monospace, monospace" font-size="12">resampled runs · fixed seed</text>';
  }
  return svg;
}

function buildEngine() {
  const stack = $('stack');
  stack.replaceChildren();
  LAYERS.forEach((layer, index) => {
    const plate = document.createElement('div');
    plate.className = 'plate';
    plate.id = `pl${index}`;
    plate.innerHTML = `${PLATE_ART[index]}<div class="plabel mono"><span style="color:${layer[2]}">${layer[0]}</span> · ${layer[1]}</div>`;
    stack.appendChild(plate);
  });
  const parts = [];
  for (let k = 0; k < 40; k += 1) {
    const dot = document.createElement('div');
    dot.className = 'pt';
    const color = ['#2DD4BF', '#7C9CFF', '#FF4F93', '#F2C14E'][k % 4];
    dot.style.color = color;
    dot.style.background = color;
    stack.appendChild(dot);
    parts.push({ e: dot, x: (rnd(k) - 0.5) * 460, y: (rnd(k + 9) - 0.5) * 260, ph: rnd(k + 30), sp: 0.5 + rnd(k + 60) * 0.6 });
  }
  const domains = ['Credit', 'Hiring', 'Insurance', 'Claims', 'Benefits', 'LLM agents'];
  const chips = domains.map((domain, index) => {
    const chip = document.createElement('div');
    chip.className = 'chipf';
    chip.textContent = domain;
    chip.style.color = index === 5 ? '#7C9CFF' : '#C9CFDA';
    stack.appendChild(chip);
    return chip;
  });

  $('panel').innerHTML = `${PHASES.map((phase, index) => (phase[3]
    ? `<div class="dp" id="dp${index}"><div class="eb mono" style="color:${LAYERS[phase[2]][2]}">◣ ${phase[3]}</div><div class="h">${phase[4]}</div><div class="p">${phase[5]}</div><div class="card">${phase[6]}</div></div>`
    : '')).join('')}<div class="dp" id="dpEnd" style="display:flex;flex-direction:column;justify-content:center"><div class="eb mono" style="color:#FF4F93">◣ JANUS</div><div style="font-size:72px;letter-spacing:-.05em;line-height:1;margin-top:18px">Screen your AI<br>before it <span style="color:#FF4F93">screens people.</span></div><div class="p" style="margin-top:24px">Credit · Hiring · Insurance · Claims · Benefits · LLM agents</div></div>`;

  $('bins').innerHTML = `${BINS.map((bin, index) => `<div style="position:absolute;left:${24 + index * 216}px;top:150px;width:200px;height:260px;border:1.5px dashed ${bin[2]};border-radius:16px;opacity:.9"><div class="mono" style="padding:12px 14px;font-size:12px;letter-spacing:.14em;color:${bin[2]}">${bin[0]}</div><div style="position:absolute;bottom:12px;left:14px;right:10px;font-size:13px;color:#8A93A6">${bin[1]}</div></div>`).join('')}${FEATURES.map((feature, index) => `<div class="mono" id="ft${index}" style="position:absolute;padding:6px 10px;border-radius:999px;border:1px solid #2A3346;background:#0E121A;font-size:12px;white-space:nowrap;max-width:188px;overflow:hidden">${feature[0]}</div>`).join('')}`;

  $('meth').innerHTML = `<div style="position:absolute;left:24px;right:24px;top:20px;display:flex;gap:8px">${METHODS.map((method, index) => `<div id="mt${index}" class="mono" style="flex:1;font-size:11px;letter-spacing:.1em;padding:8px 6px;border-radius:8px;border:1px solid #1C2230;text-align:center;color:#6B7385">${method[0].toUpperCase()}</div>`).join('')}</div>
    <div id="mdesc" style="position:absolute;left:28px;right:28px;bottom:22px;font-size:16px;line-height:1.45;color:#C9CFDA;min-height:48px"></div>
    <svg id="mv" width="680" height="300" viewBox="0 0 680 300" style="position:absolute;left:0;top:66px"></svg>`;

  $('rep').innerHTML = `${REPORT.map((row, index) => `<div id="rr${index}" style="display:grid;grid-template-columns:1fr 160px 70px;gap:16px;align-items:center;padding:20px 0;border-bottom:1px solid #161B25"><span style="font-size:18px">${row[0]}</span><svg width="160" height="20"><line x1="0" y1="10" x2="160" y2="10" stroke="#1E2533" stroke-width="2"/><line x1="${row[3] * 160 - 26}" y1="10" x2="${row[3] * 160 + 26}" y2="10" stroke="${row[2]}" stroke-width="3"/><circle cx="${row[3] * 160}" cy="10" r="5" fill="${row[2]}"/></svg><span class="mono" style="color:${row[2]};font-weight:600;font-size:15px;letter-spacing:.1em">${row[1]}</span></div>`).join('')}
    <div class="mono" style="margin-top:22px;font-size:13px;color:#6B7385">ILLUSTRATIVE REPORT · every figure carries its run ID and seed</div><div id="fixr" style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap"><span class="mono" style="font-size:13px;padding:8px 12px;border-radius:8px;border:1px solid #2DD4BF;color:#2DD4BF">FIX · verify self-reported fields</span><span class="mono" style="font-size:13px;padding:8px 12px;border-radius:8px;border:1px solid #2DD4BF;color:#2DD4BF">FIX · honest route in for shut-out groups</span></div>`;

  return { parts, chips };
}

const DURATION = 30;
const GAP = 112;

function renderEngine(t: number, parts: { e: HTMLElement; x: number; y: number; ph: number; sp: number }[], chips: HTMLElement[]) {
  t = clamp(t, 0, DURATION);
  const phaseIndex = PHASES.findIndex((phase) => t >= phase[0] && t < phase[1]);
  const active = phaseIndex >= 0 ? PHASES[phaseIndex][2] : -2;
  const assembled = ease2(seg(t, 0, 3.2));
  const outro = ease2(seg(t, 27.4, 29.6));
  const rotateZ = -38 + Math.sin(t * 0.25) * 4;
  const rotateX = 60 - 4 * outro;
  const scale = lerp(1.08, 0.95, outro);
  $('stack').style.transform = `scale(${scale}) rotateX(${rotateX}deg) rotateZ(${rotateZ}deg)`;
  LAYERS.forEach((layer, index) => {
    const plate = $(`pl${index}`);
    const drop = ease(seg(t, 0.2 + index * 0.35, 1.1 + index * 0.35));
    const on = active === index || (active === -2 && t > 27.5);
    const lift = active === index ? 36 : 0;
    const z = index * GAP * lerp(0.4, 1, assembled) + lift + (1 - drop) * 500;
    plate.style.transform = `translateZ(${z}px)`;
    plate.style.opacity = String(drop * (active >= 0 && active !== index ? 0.3 : 1));
    plate.style.borderColor = on ? layer[2] : 'rgba(255,255,255,.28)';
    plate.style.boxShadow = on ? `0 0 60px ${layer[2]}55, inset 0 0 40px ${layer[2]}22` : 'none';
    plate.style.background = on ? 'rgba(14,18,28,.88)' : 'rgba(10,13,20,.6)';
  });
  document.querySelectorAll('.ec').forEach((cell, index) => {
    const lit = active === 3 && (index * 7 + Math.floor(t * 8)) % 11 === 0;
    cell.setAttribute('fill', lit ? '#2DD4BF' : '#13202A');
  });
  parts.forEach((part) => {
    const u = (t * part.sp * 0.35 + part.ph) % 1;
    const z = u * 4 * GAP * lerp(0.4, 1, assembled);
    part.e.style.transform = `translate3d(${part.x}px,${part.y}px,${z}px)`;
    part.e.style.opacity = String(seg(t, 2.6, 3.4) * Math.sin(u * Math.PI) * (active === -1 ? 0.4 : 1));
  });
  chips.forEach((chip, index) => {
    const angle = (index / chips.length) * Math.PI * 2 + t * 0.18;
    const shown = ease(seg(t, 1.4 + index * 0.15, 2.0 + index * 0.15));
    chip.style.opacity = String(shown * (active === 0 || active < 0 ? 1 : 0.25));
    chip.style.transform = `translate3d(${Math.cos(angle) * 380 - 50}px,${Math.sin(angle) * 250 - 18}px,-10px) rotateZ(${-rotateZ}deg) rotateX(${-rotateX}deg)`;
  });
  PHASES.forEach((phase, index) => {
    if (!phase[3]) return;
    const shown = ease(seg(t, phase[0] + 0.1, phase[0] + 0.6)) * (1 - seg(t, phase[1] - 0.35, phase[1]));
    fade($(`dp${index}`), shown, 20);
  });
  fade($('dpEnd'), ease(seg(t, 27.6, 28.3)), 20);
  $('title').style.opacity = String(t < 3.6 ? 1 - seg(t, 3.2, 3.6) : 0);

  const sources = t - 3.5;
  [0, 1, 2].forEach((index) => {
    const group = document.getElementById(`src${index}`);
    if (group) group.setAttribute('opacity', String(ease(seg(sources, 0.3 + index * 0.3, 0.7 + index * 0.3))));
  });
  document.querySelectorAll('.inp').forEach((dot, index) => {
    const lane = index % 3;
    const y0 = [110, 220, 330][lane];
    const u = (sources * 0.5 + index * 0.19) % 1;
    dot.setAttribute('cx', String(lerp(240, 380, u)));
    dot.setAttribute('cy', String(lerp(y0, 220, u)));
    dot.setAttribute('opacity', sources > 1 ? '1' : '0');
  });
  const outs = document.getElementById('outs');
  if (outs) {
    const count = Math.floor(clamp(sources - 1.2, 0, 3) * 3);
    let marks = '';
    for (let j = 0; j < Math.min(6, count); j += 1) {
      const ok = (j * 5) % 3 !== 0;
      marks += `<text x="612" y="${150 + j * 24}" fill="${ok ? '#2DD4BF' : '#FF4F93'}" font-family="Geist Mono, ui-monospace, monospace" font-size="13">${ok ? 'yes' : 'no'}</text>`;
    }
    outs.innerHTML = marks;
  }

  const policy = t - 7.5;
  FEATURES.forEach((feature, index) => {
    const node = $(`ft${index}`);
    const shown = ease2(seg(policy, 0.5 + index * 0.18, 1.2 + index * 0.18));
    const startX = 24 + (index % 5) * 128;
    const startY = 20 + Math.floor(index / 5) * 44;
    const count = FEATURES.slice(0, index).filter((item) => item[1] === feature[1]).length;
    node.style.left = `${lerp(startX, 30 + feature[1] * 216, shown)}px`;
    node.style.top = `${lerp(startY, 196 + count * 42, shown)}px`;
    node.style.opacity = String(ease(seg(policy, 0.1, 0.5)));
    node.style.color = shown > 0.9 ? ['#F2C14E', '#2DD4BF', '#8A93A6'][feature[1]] : '#C9CFDA';
  });

  const agent = t - 11.5;
  const loop = seg(agent, 0.3, 3.2);
  const loopPath = $('lpA');
  if (loopPath) loopPath.style.strokeDashoffset = String(880 * (1 - loop));
  [0, 1, 2, 3].forEach((index) => {
    const group = document.getElementById(`ln${index}`);
    if (!group) return;
    const on = Math.floor(loop * 4) === index || (loop >= 1 && index === 3);
    group.children[0].setAttribute('stroke', on ? '#7C9CFF' : '#2A3346');
    group.children[1].setAttribute('fill', on ? '#fff' : '#8A93A6');
    const move = document.getElementById(`mv${index}`);
    if (!move) return;
    const shown = ease(seg(agent, 0.6 + index * 0.55, 1 + index * 0.55));
    move.setAttribute('opacity', String(shown));
    move.setAttribute('transform', `translate(${(1 - shown) * 30},0)`);
  });

  const methods = t - 15;
  const methodIndex = clamp(Math.floor(methods / 2.25), 0, 3);
  const methodProgress = (methods - methodIndex * 2.25) / 2.25;
  if (t >= 15 && t < 24) {
    $('mv').innerHTML = methodSvg(methodIndex, methodProgress);
    $('mdesc').textContent = METHODS[methodIndex][1];
    [0, 1, 2, 3].forEach((index) => {
      const tab = $(`mt${index}`);
      const on = index === methodIndex;
      tab.style.color = on ? '#050608' : '#6B7385';
      tab.style.background = on ? '#2DD4BF' : 'transparent';
      tab.style.borderColor = on ? '#2DD4BF' : '#1C2230';
    });
  }

  const verdict = t - 24;
  REPORT.forEach((_, index) => fade($(`rr${index}`), ease(seg(verdict, 0.3 + index * 0.35, 0.7 + index * 0.35)), 10));
  fade($('fixr'), ease(seg(verdict, 2, 2.5)), 10);
  $('tag').textContent = active >= 0 ? `LAYER ${LAYERS[active][0]} · ${LAYERS[active][1]}` : '';
  $('gA').style.transform = `translate(${-100 + Math.sin(t * 0.3) * 160}px,${-100 + Math.cos(t * 0.26) * 120}px)`;
  $('gB').style.transform = `translate(${900 + Math.cos(t * 0.28) * 160}px,${300 + Math.sin(t * 0.22) * 120}px)`;
  $('grid').style.transform = `translateY(${(t * 6) % 80}px)`;
  $('prog').style.width = `${(t / DURATION) * 100}%`;
}

function demoAccuracy(k: number) {
  let svg = '';
  for (let i = 0; i < 10; i += 1) {
    const x = 20 + i * 34;
    const on = k > i / 12;
    svg += `<rect x="${x}" y="40" width="24" height="24" rx="6" fill="${on ? 'rgba(45,212,191,.16)' : '#121722'}" stroke="${on ? '#2DD4BF' : '#232A38'}"/>${on ? `<path d="M${x + 6} 52 l5 5 l8 -9" stroke="#2DD4BF" stroke-width="2.2" fill="none"/>` : ''}`;
    svg += `<rect x="${x}" y="80" width="24" height="24" rx="6" fill="#121722" stroke="#232A38"/>`;
  }
  svg += '<text x="20" y="30" fill="#8A93A6" font-family="Geist Mono,monospace" font-size="11" letter-spacing="1.5">PREDICTED</text><text x="20" y="125" fill="#8A93A6" font-family="Geist Mono,monospace" font-size="11" letter-spacing="1.5">WHAT HAPPENED</text>';
  const stamp = seg(k, 0.85, 1);
  if (stamp > 0) svg += `<g transform="translate(250 160) rotate(-6) scale(${0.6 + 0.4 * back(stamp)})"><rect x="-90" y="-20" width="180" height="34" rx="8" fill="none" stroke="#2DD4BF" stroke-width="2.5"/><text x="0" y="3" text-anchor="middle" fill="#2DD4BF" font-family="Geist Mono,monospace" font-size="14" font-weight="600">REVIEW PASSED</text></g>`;
  return svg;
}

function demoGameable(k: number) {
  let path = 'M10 150';
  for (let i = 0; i <= 34; i += 1) path += ` L${10 + i * 10} ${150 - i * 3.2 - 10 * Math.sin(i / 5)}`;
  let svg = `<rect x="10" y="10" width="348" height="160" rx="12" fill="#0B0E15" stroke="#1C2230"/><path d="${path} L358 10 L10 10Z" fill="rgba(45,212,191,.08)"/><path d="${path}" fill="none" stroke="#2DD4BF" stroke-width="2" stroke-dasharray="5 6"/><text x="346" y="30" text-anchor="end" fill="#2DD4BF" font-family="Geist Mono,monospace" font-size="11" letter-spacing="1.5">YES</text><text x="24" y="160" fill="#8A93A6" font-family="Geist Mono,monospace" font-size="11" letter-spacing="1.5">NO</text>`;
  const move = ease2(seg(k, 0.25, 0.75));
  const x = lerp(130, 210, move);
  const y = lerp(130, 60, move);
  const color = move > 0.95 ? '#FF4F93' : '#5B6475';
  svg += `<path d="M130 130 L${x} ${y}" stroke="#F2C14E" stroke-width="2.5" stroke-dasharray="4 5"/><circle cx="130" cy="130" r="6" fill="none" stroke="#5B6475" stroke-width="2"/><circle cx="${x}" cy="${y}" r="9" fill="${color}"/>`;
  if (move > 0.2) svg += `<text x="${x + 16}" y="${y + 18}" fill="#F2C14E" font-family="Geist Mono,monospace" font-size="12">edits one field</text>`;
  if (move > 0.95) svg += `<text x="${x + 16}" y="${y - 6}" fill="#FF4F93" font-family="Geist Mono,monospace" font-size="13" font-weight="600">now YES</text>`;
  return svg;
}

function demoFairness(k: number) {
  let svg = '';
  [0, 1].forEach((i) => {
    const x = 10 + i * 184;
    svg += `<rect x="${x}" y="8" width="164" height="112" rx="12" fill="#0E121A" stroke="#2A3346"/>`;
    ['same skills', 'same history', 'same income'].forEach((line, j) => {
      svg += `<text x="${x + 14}" y="${34 + j * 22}" fill="#C9CFDA" font-family="Geist,Inter,sans-serif" font-size="13">${line}</text>`;
    });
    svg += `<text x="${x + 14}" y="104" fill="#F2C14E" font-family="Geist Mono,monospace" font-size="12">group trait ${i ? 'B' : 'A'}</text>`;
    const shown = seg(k, 0.3 + i * 0.2, 0.5 + i * 0.2);
    if (shown > 0) {
      const ok = i === 0;
      svg += `<g opacity="${shown}"><rect x="${x + 22}" y="134" width="120" height="34" rx="9" fill="none" stroke="${ok ? '#2DD4BF' : '#FF4F93'}" stroke-width="2"/><text x="${x + 82}" y="156" text-anchor="middle" fill="${ok ? '#2DD4BF' : '#FF4F93'}" font-family="Geist Mono,monospace" font-size="14" font-weight="600">${ok ? 'YES' : 'NO'}</text></g>`;
    }
  });
  if (k > 0.82) svg += `<text x="184" y="178" text-anchor="middle" fill="#FF4F93" font-family="Geist Mono,monospace" font-size="12" opacity="${seg(k, 0.82, 0.9)}">✕ different answer</text>`;
  return svg;
}

function storyProgress() {
  const story = $('story').getBoundingClientRect();
  return clamp(-story.top / Math.max(1, story.height - window.innerHeight));
}

export function startSiteMotion() {
  if (!document.getElementById('story') || !document.getElementById('ic')) return () => {};
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let alive = true;
  const stops: Array<() => void> = [];
  const listen = (target: EventTarget, type: string, fn: EventListener, options?: AddEventListenerOptions) => {
    target.addEventListener(type, fn, options);
    stops.push(() => target.removeEventListener(type, fn, options));
  };
  const frames: number[] = [];
  const loop = (fn: (now: number) => void) => {
    let id = 0;
    const tick = (now: number) => {
      if (!alive) return;
      fn(now);
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    frames.push(id);
    stops.push(() => cancelAnimationFrame(id));
  };

  const { parts, chips } = buildEngine();
  const fitFrame = (id: string) => {
    const node = $(id);
    const scale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    node.style.transform = `scale(${scale})`;
  };

  let outroProgress = 0;
  const onScroll = () => {
    const progress = storyProgress();
    const introFade = clamp((progress - 0.3039) / 0.03);
    const intro = $('introLayer');
    intro.style.opacity = String(1 - introFade);
    intro.style.transform = `scale(${1 - 0.06 * introFade})`;
    intro.style.filter = introFade > 0 ? `blur(${6 * introFade}px)` : 'none';
    intro.style.pointerEvents = introFade > 0.5 ? 'none' : 'auto';
    intro.setAttribute('aria-hidden', introFade > 0.5 ? 'true' : 'false');

    const howIn = clamp((progress - 0.3195) / 0.03);
    const howOut = clamp((progress - 0.4996) / 0.024);
    const howFade = howIn * (1 - howOut);
    const how = $('howLayer');
    how.style.opacity = String(howFade);
    how.style.transform = `scale(${1.06 - 0.06 * howIn + 0.05 * howOut})`;
    how.style.filter = progress > 0.4996 ? `blur(${6 * howOut}px)` : 'none';
    how.style.pointerEvents = howFade > 0.5 ? 'auto' : 'none';
    how.setAttribute('aria-hidden', howFade > 0.5 ? 'false' : 'true');

    const outFade = clamp((progress - 0.5115) / 0.024);
    const outro = $('outLayer');
    outro.style.opacity = String(outFade);
    outro.style.pointerEvents = outFade > 0.5 ? 'auto' : 'none';
    outro.setAttribute('aria-hidden', outFade > 0.5 ? 'false' : 'true');
    outroProgress = clamp((progress - 0.5298) / 0.47);
    renderEngine(reduced ? DURATION - 0.5 : clamp((progress - 0.3352) / 0.159) * DURATION, parts, chips);
  };
  let scrollQueued = false;
  listen(window, 'scroll', () => {
    if (!alive || scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      scrollQueued = false;
      if (alive) onScroll();
    });
  }, { passive: true });
  listen(window, 'resize', () => {
    fitFrame('aframe');
    fitFrame('oframe');
    onScroll();
  });
  fitFrame('aframe');
  fitFrame('oframe');
  onScroll();

  const canvas = $('ic') as HTMLCanvasElement;
  const context = canvas.getContext('2d');
  if (!context) return () => { alive = false; stops.forEach((stop) => stop()); };

  let width = 0;
  let height = 0;
  let ratio = 1;
  const resizeCanvas = () => {
    ratio = Math.min(2, devicePixelRatio || 1);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  };
  listen(window, 'resize', resizeCanvas);
  resizeCanvas();

  const gateZ = 2200;
  const count = Math.min(900, Math.round((window.innerWidth * window.innerHeight) / 1600));
  const particles = Array.from({ length: count }, (_, i) => {
    const fateRoll = rnd(i * 3.1);
    const fate = fateRoll < 0.46 ? 0 : fateRoll < 0.78 ? 1 : 2;
    return {
      sx: (rnd(i) - 0.5) * 9000,
      sy: (rnd(i + 7) - 0.5) * 4200 + 300,
      sz: 6500 + rnd(i + 11) * 3000,
      ph: rnd(i + 19),
      sp: 0.045 + rnd(i + 23) * 0.05,
      fate,
      r: 0.7 + rnd(i + 29) * 1.1,
      ex: (fate === 1 ? 1 : -1) * (900 + rnd(i + 31) * 1400),
      ey: (fate === 1 ? 380 : -420) + (rnd(i + 37) - 0.5) * 500,
    };
  });
  const bez = (a: number, b: number, c: number, u: number) => {
    const v = 1 - u;
    return v * v * a + 2 * v * u * b + u * u * c;
  };
  let cameraZ = -900;
  let cameraY = 0;
  const project = (x: number, y: number, z: number) => {
    const dz = z - cameraZ;
    if (dz < 40) return null;
    const focal = (Math.min(width, height) * 1.05) / dz;
    return [width / 2 + x * focal, height * 0.47 + (y - cameraY) * focal, focal] as const;
  };

  const drawIntro = (time: number, progress: number) => {
    context.clearRect(0, 0, width, height);
    const sky = context.createRadialGradient(width / 2, height * 0.45, 0, width / 2, height * 0.45, Math.max(width, height) * 0.75);
    sky.addColorStop(0, '#080C16');
    sky.addColorStop(1, '#04050A');
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);
    cameraZ = lerp(-900, gateZ + 700, ease2(seg(progress, 0.12, 0.42)));
    cameraY = lerp(0, -60, seg(progress, 0.12, 0.42));
    context.lineWidth = 1;
    const floor = 620;
    for (let k = -24; k <= 24; k += 1) {
      const start = project(k * 500, floor, cameraZ + 60);
      const end = project(k * 500, floor, cameraZ + 16000);
      if (!start || !end) continue;
      context.strokeStyle = `rgba(45,212,191,${0.32 * (1 - Math.abs(k) / 26)})`;
      context.beginPath();
      context.moveTo(start[0], start[1]);
      context.lineTo(end[0], end[1]);
      context.stroke();
    }
    const offset = (time * 240) % 600;
    for (let k = 0; k < 30; k += 1) {
      const z = cameraZ + 120 + k * 600 - offset;
      const start = project(-12000, floor, z);
      const end = project(12000, floor, z);
      if (!start || !end) continue;
      context.strokeStyle = `rgba(45,212,191,${0.3 * Math.exp(-k / 12)})`;
      context.beginPath();
      context.moveTo(start[0], start[1]);
      context.lineTo(end[0], end[1]);
      context.stroke();
    }
    for (let k = -24; k <= 24; k += 2) {
      const start = project(k * 500, -1500, cameraZ + 60);
      const end = project(k * 500, -1500, cameraZ + 16000);
      if (!start || !end) continue;
      context.strokeStyle = `rgba(255,79,147,${0.07 * (1 - Math.abs(k) / 26)})`;
      context.beginPath();
      context.moveTo(start[0], start[1]);
      context.lineTo(end[0], end[1]);
      context.stroke();
    }
    const gate = project(0, 0, gateZ);
    if (gate) {
      const radius = 1150 * gate[2];
      context.save();
      context.translate(gate[0], gate[1]);
      const glow = context.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius * 1.6);
      glow.addColorStop(0, 'rgba(124,156,255,.18)');
      glow.addColorStop(0.55, 'rgba(255,79,147,.06)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      context.fillStyle = glow;
      context.beginPath();
      context.arc(0, 0, radius * 1.6, 0, 7);
      context.fill();
      context.lineWidth = Math.max(1.5, 3 * gate[2] * 3);
      context.strokeStyle = 'rgba(45,212,191,.75)';
      context.beginPath();
      context.arc(0, 0, radius, Math.PI * 0.55, Math.PI * 1.45);
      context.stroke();
      context.strokeStyle = 'rgba(255,79,147,.75)';
      context.beginPath();
      context.arc(0, 0, radius, -Math.PI * 0.45, Math.PI * 0.45);
      context.stroke();
      context.setLineDash([6, 14]);
      context.lineDashOffset = -time * 30;
      context.strokeStyle = 'rgba(255,255,255,.25)';
      context.lineWidth = 1.2;
      context.beginPath();
      context.arc(0, 0, radius * 0.82, 0, 7);
      context.stroke();
      context.setLineDash([]);
      context.fillStyle = 'rgba(138,147,166,.9)';
      context.font = `${Math.max(10, 14 * gate[2] * 3)}px "Geist Mono",monospace`;
      context.textAlign = 'center';
      if (progress > 0.04) context.fillText('AI DECIDES', 0, -radius - 14);
      context.restore();
    }
    const particleAlpha = 1 - seg(progress, 0.42, 0.55) * 0.85;
    particles.forEach((particle) => {
      const u = (particle.ph + time * particle.sp) % 1;
      let x: number;
      let y: number;
      let z: number;
      if (u < 0.62) {
        const k = u / 0.62;
        x = bez(particle.sx, particle.sx * 0.12, 0, k);
        y = bez(particle.sy, particle.sy * 0.1, 0, k);
        z = bez(particle.sz, gateZ + 1600, gateZ, k);
      } else {
        const k = (u - 0.62) / 0.38;
        let exitX = particle.ex;
        let exitY = particle.ey;
        if (particle.fate === 2) {
          const swap = ease2(seg(k, 0.35, 0.75));
          exitX = lerp(Math.abs(particle.ex), -Math.abs(particle.ex), swap);
          exitY = lerp(380, -420, swap);
        }
        x = bez(0, exitX * 0.35, exitX, k);
        y = bez(0, exitY * 0.3, exitY, k);
        z = bez(gateZ, gateZ - 500, cameraZ - 200, k);
      }
      const point = project(x, y, z);
      if (!point || point[0] < -50 || point[0] > width + 50 || point[1] < -50 || point[1] > height + 50) return;
      let color = '200,210,230';
      if (u >= 0.62) {
        const k = (u - 0.62) / 0.38;
        color = particle.fate === 0 ? '45,212,191' : particle.fate === 1 ? '91,100,117' : k > 0.5 ? '255,79,147' : '91,100,117';
      }
      const radius = Math.max(0.6, Math.min(7, particle.r * point[2] * 7));
      const fog = clamp(1 - (z - cameraZ) / 9000);
      context.fillStyle = `rgba(${color},${(0.25 + 0.75 * fog) * particleAlpha})`;
      context.beginPath();
      context.arc(point[0], point[1], radius, 0, 7);
      context.fill();
      if (radius > 2.4 && u >= 0.62) {
        context.fillStyle = `rgba(${color},${0.12 * particleAlpha})`;
        context.beginPath();
        context.arc(point[0], point[1], radius * 3, 0, 7);
        context.fill();
      }
    });
  };

  const paintIntro = (progress: number) => {
    const heroFade = 1 - seg(progress, 0.1, 0.2);
    const hero = $('iHero');
    hero.style.opacity = String(heroFade);
    hero.style.transform = `translateY(calc(-50% - ${(1 - heroFade) * 60}px)) scale(${1 + 0.06 * (1 - heroFade)})`;
    hero.style.visibility = heroFade > 0 ? 'visible' : 'hidden';
    $('iLegend').style.opacity = String(heroFade);
    $('iScroll').style.opacity = String(heroFade);
    const gapOne = seg(progress, 0.44, 0.5) * (1 - seg(progress, 0.62, 0.66));
    $('iGap1').style.opacity = String(gapOne);
    $('iGap1').style.transform = `translateY(${(1 - seg(progress, 0.44, 0.5)) * 30}px)`;
    $('iGap2').style.opacity = String(seg(progress, 0.64, 0.7));
    const cards = [ease(seg(progress, 0.47, 0.56)), ease(seg(progress, 0.68, 0.76)), ease(seg(progress, 0.8, 0.88))];
    const spread = ease2(seg(progress, 0.64, 0.74));
    const layout = [
      [cards[0], lerp(0, -470, spread), 0, lerp(0, 16, spread), lerp(1, 0.55, seg(progress, 0.7, 0.8))],
      [cards[1], 0, 0, 0, 1],
      [cards[2], 470, 0, -16, 1],
    ];
    $('iCards').style.transform = `scale(${Math.min(1, window.innerWidth / 1450)})`;
    layout.forEach((card, index) => {
      const node = $(`ic${index}`);
      const [shown, x, y, rotate, opacity] = card;
      node.style.opacity = String(shown * opacity);
      node.style.transform = `translate3d(${x}px,${y + (1 - shown) * 80}px,${-(1 - shown) * 300}px) rotateY(${rotate}deg)`;
    });
    $('d0').innerHTML = demoAccuracy(seg(progress, 0.5, 0.6));
    $('d1').innerHTML = demoGameable(seg(progress, 0.73, 0.86));
    $('d2').innerHTML = demoFairness(seg(progress, 0.85, 0.98));
    $('ic0').style.borderColor = spread > 0 ? 'rgba(45,212,191,.4)' : 'rgba(45,212,191,.6)';
    $('ic1').style.borderColor = 'rgba(255,79,147,.55)';
    $('ic2').style.borderColor = 'rgba(255,79,147,.55)';
  };

  const cells = [...document.querySelectorAll('#ogrid i')];
  const rank = cells.map((_, index) => ((index * 2654435761) >>> 0) % 1000);
  const order = cells.map((_, index) => index).sort((a, b) => rank[a] - rank[b]);
  const position: number[] = [];
  order.forEach((cell, index) => { position[cell] = index; });
  const words = [...document.querySelectorAll<HTMLElement>('.ow')];
  const scenes: [string, number, number][] = [
    ['oA', 0, 0.2], ['oB', 0.2, 0.38], ['oC', 0.38, 0.54], ['oD', 0.54, 0.69], ['oE', 0.69, 0.85], ['oF', 0.85, 1.01],
  ];
  const goal = Number($('o58').dataset.target) || 58;

  const drawOutro = (progress: number, time: number) => {
    scenes.forEach(([id, start, end]) => {
      const node = $(id);
      const shown = ease(seg(progress, start, start + 0.035)) * (end > 1 ? 1 : 1 - seg(progress, end - 0.035, end));
      node.style.opacity = String(shown);
      node.style.visibility = shown > 0 ? 'visible' : 'hidden';
      node.style.transform = `scale(${1 + 0.04 * (1 - shown)})`;
      node.style.filter = shown < 1 ? `blur(${(1 - shown) * 6}px)` : 'none';
    });
    $('ofloor').style.backgroundPosition = `0 ${(time * 40) % 90}px`;
    $('og1').style.transform = `translate(${1000 + Math.sin(time * 0.3) * 200}px,${-200 + Math.cos(time * 0.25) * 150}px)`;
    $('og2').style.transform = `translate(${-200 + Math.cos(time * 0.28) * 200}px,${400 + Math.sin(time * 0.22) * 150}px)`;

    const revealed = seg(progress, 0.02, 0.12);
    const lit = Math.round(300 * ease2(revealed));
    cells.forEach((cell, index) => {
      const place = position[index];
      const on = place < lit;
      cell.className = on ? (place % 100 < goal ? 'pk' : 'on') : '';
    });
    $('o58').textContent = `${Math.round(goal * ease2(revealed))}%`;
    const wordCount = Math.round(words.length * seg(progress, 0.03, 0.12));
    words.forEach((word, index) => word.classList.toggle('on', index < wordCount));
    const stats = ease(seg(progress, 0.1, 0.13));
    $('ostats').style.opacity = String(stats);
    $('ostats').style.transform = `translateY(${(1 - stats) * 20}px)`;
    $('ogrid').style.transform = `rotateX(${52 - 8 * seg(progress, 0, 0.2)}deg) rotateZ(${-32 + 10 * seg(progress, 0, 0.2)}deg) translateZ(${-60 + 60 * ease(seg(progress, 0, 0.06))}px)`;

    const ring = seg(progress, 0.2, 0.38);
    const rotation = -40 + ring * 220;
    document.querySelectorAll<HTMLElement>('.oa').forEach((card, index) => {
      const angle = index * 60 + rotation;
      const depth = Math.cos((angle * Math.PI) / 180);
      card.style.transform = `rotateY(${angle}deg) translateZ(620px) rotateY(${-angle * 0.85}deg)`;
      card.style.opacity = String(0.25 + 0.75 * clamp((depth + 1) / 2));
      card.style.borderColor = depth > 0.6 ? 'rgba(45,212,191,.6)' : 'rgba(255,255,255,.18)';
    });
    $('oring').style.transform = `rotateX(-8deg) translateY(${-20 * Math.sin(time * 0.6)}px)`;

    document.querySelectorAll<HTMLElement>('.ow2').forEach((card, index) => {
      const shown = ease2(seg(progress, 0.39 + index * 0.012, 0.43 + index * 0.012));
      card.style.left = `${index * 420}px`;
      card.style.opacity = String(shown);
      card.style.transform = `translate3d(0,${(1 - shown) * 140}px,${-(1 - shown) * 1400}px) rotateX(${(1 - shown) * 35}deg) rotateY(${(index - 1.5) * -4}deg)`;
    });

    const plate = ease2(seg(progress, 0.55, 0.62));
    $('oplate').style.transform = `rotateX(${lerp(70, 14, plate)}deg) rotateY(${lerp(-30, -10, plate)}deg) translateZ(${lerp(-400, 0, plate)}px)`;
    $('oplate').style.opacity = String(plate);
    [0, 1, 2, 3].forEach((index) => {
      $(`or${index}`).style.opacity = String(ease(seg(progress, 0.575 + index * 0.01, 0.595 + index * 0.01)));
    });
    $('oscan').style.top = `${120 + ((time * 0.35) % 1) * 420}px`;

    [0, 1].forEach((index) => {
      const shown = ease2(seg(progress, 0.7 + index * 0.025, 0.76 + index * 0.025));
      const card = $(`ot${index}`);
      card.style.opacity = String(shown);
      card.style.transform = `rotateY(${(1 - shown) * (index ? -70 : 70)}deg) translateZ(${-(1 - shown) * 600}px)`;
    });

    const portal = ease2(seg(progress, 0.85, 0.93));
    const ringNode = $('oportal');
    ringNode.style.transform = `scale(${lerp(0.35, 1, portal)}) rotate(${time * 6}deg)`;
    ringNode.style.opacity = String(portal);
  };

  const started = performance.now();
  loop((now) => {
    const time = reduced ? 2 : (now - started) / 1000;
    const progress = clamp(storyProgress() / 0.3012);
    if ($('story').getBoundingClientRect().bottom > 0 && $('introLayer').style.opacity !== '0') {
      drawIntro(time, progress);
      paintIntro(progress);
    }
    if ($('outLayer').style.opacity !== '0' && $('outLayer').style.opacity !== '') drawOutro(outroProgress, time);
  });

  return () => {
    alive = false;
    frames.forEach((id) => cancelAnimationFrame(id));
    stops.forEach((stop) => stop());
  };
}
