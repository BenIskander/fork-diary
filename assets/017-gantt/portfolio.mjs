// Run from the checkout root in the offline test environment with RESULTS set. Only the comparison
// frames are composed here. The input images are unmodified browser captures.
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const root = process.env.RESULTS;
const read = path => readFileSync(`${root}/${path}`);
const json = path => JSON.parse(read(path).toString('utf8').replace(/^\uFEFF/, ''));
const versions = ['before', 'after'];
const palette = ['#51637b', '#006a63'];
const number = value => {
  if (!Number.isFinite(value) || value < 0) throw Error('Missing or invalid metric');
  return value;
};
const fmt = (value, digits = 0) => number(value).toLocaleString('en-US', {
  minimumFractionDigits: digits, maximumFractionDigits: digits,
});
const css = `
* { box-sizing: border-box; }
body { margin: 0; width: 3000px; color: #102e43; background: #f1f5f7;
  font: 36px/1.2 Arial, sans-serif; font-variant-numeric: tabular-nums; }
header { padding: 46px 60px 44px; color: white; background: #102e43; }
header div { display: flex; align-items: center; justify-content: space-between;
  color: #c4d8e4; font-size: 31px; font-weight: bold; letter-spacing: 3px; }
header b { display: inline-flex; align-items: center; }
header b::before { content: ''; display: inline-block; background: #ef9e60; width: 53px;
  height: 13px; margin-right: 22px; }
h1 { font-size: 82px; line-height: 1.08; margin: 24px 0 0; letter-spacing: -2px; }
main { display: grid; grid-template-columns: 1440px 1440px; gap: 40px; padding: 40px 40px 0; }
article { background: white; border-top: 12px solid var(--key); }
h2 { font-size: 49px; line-height: 1.15; margin: 0; padding: 36px 34px; letter-spacing: -0.7px; }
h2 b { color: var(--key); }
.metrics { display: grid; grid-template-columns: 1fr 1.1fr 0.6fr 0.9fr;
  background: #e7eff3; margin: 0 30px; padding: 24px 26px; }
.metrics span { color: #425767; font-size: 31px; white-space: nowrap; }
.metrics strong { display: block; font-size: 50px; color: #102e43; }
figure { margin: 0; padding: 24px 0; }
img { display: block; margin: 0 auto; height: auto; }
footer { padding: 35px 60px 43px; font-size: 35px; color: #385163; line-height: 1.36; }
footer b { color: #102e43; }
footer p { margin: 3px 0; }
.closeup { grid-template-columns: 2920px; gap: 28px; }
.closeup article { display: grid; grid-template-columns: 830px 2090px; align-items: center; }
.closeup h2 { padding: 35px 35px 12px; font-size: 46px; }
.closeup h2 b { display: block; margin-bottom: 8px; font-size: 60px; }
.closeup .metrics { grid-template-columns: 1fr 1fr .48fr; margin: 17px 30px 33px; padding: 16px 24px; }
.closeup .metrics span { font-size: 29px; }
.closeup figure { padding: 28px 0; }
.line { display: grid; grid-template-columns: 168px 190px 190px 190px 190px 1fr;
  padding: 0 22px; align-items: center; }
.line span { text-align: right; white-space: nowrap; }
.line span:first-child { text-align: left; }
.names { background: #e4edf2; padding-top: 22px; font-size: 34px; font-weight: bold; }
.names span:nth-child(2), .names span:nth-child(3) { grid-column: span 2; text-align: center; }
.names span:last-child { text-align: center; }
.sub { background: #e4edf2; padding-top: 12px; padding-bottom: 20px; color: #485e70; font-size: 30px; }
.sub span:last-child { text-align: center; padding-left: 26px; }
.data { height: 111px; font-size: 36px; border-bottom: 2px solid #e6edf2; }
.data span:first-child, .data span:nth-child(even) { font-weight: bold; }
.data span:nth-child(3), .data span:nth-child(5) { color: #4b6173; }
.delta { display: grid; grid-template-columns: 1fr 174px; align-items: center; margin-left: 32px; }
.track { position: relative; height: 54px; background: #edf2f6; }
.track::after { content: ''; position: absolute; top: -5px; bottom: -5px; width: 2px;
  left: 50%; background: #546574; }
.track i { position: absolute; top: 9px; height: 36px; }
.delta strong { text-align: right; white-space: nowrap; font-size: 34px; }
`;

const header = (kicker, right, title) => `<header><div><b>FORK DIARY &nbsp; / &nbsp; MERMAID GANTT
  &nbsp; / &nbsp; ${kicker}</b><span>${right}</span></div><h1>${title}</h1></header>`;
function siteMetrics(m) {
  const ids = new Set(['mob', 'fence', 'locate', 'layout', 'demo', 'saw']);
  const bars = m.bars.filter(b => ids.has(b.id));
  if (new Set(bars.map(b => b.id)).size !== ids.size) throw Error('Incomplete site section');
  const count = pairs => pairs.filter(([a,b]) => ids.has(a) && ids.has(b)).length;
  return {ll: count(m.labelPairs), lb: count(m.barPairs), rows: new Set(bars.map(b => b.top)).size};
}
function montage(detail) {
  const metrics = versions.map(v => json(`${v}/metrics.json`)['school-1440']);
  const inputs = versions.map(v => read(`${v}/school-1440${detail ? '-detail' : ''}.png`));
  for (const img of inputs) {
    if (img.toString('ascii', 1, 4) !== 'PNG') throw Error('Expected browser PNG');
  }
  // Screenshot DPR is 2. Match pixels across the pair and never stretch vertically.
  const widest = Math.max(...inputs.map(img => img.readUInt32BE(16)));
  const site = detail && metrics.every(m => m.bars && m.labelPairs && m.barPairs);
  const cards = metrics.map((full, i) => {
    const m = site ? siteMetrics(full) : full;
    const caption = i ? '<b>AFTER</b> — Collision-aware rendering'
      : '<b>BEFORE</b> — Original Mermaid rendering';
    const summary = [
      ['Label vs. label', fmt(m.ll)], ['Label vs. bar', fmt(m.lb)],
      ['Rows', fmt(m.rows)],
      ...(detail ? [] : [['Height', fmt(m.height, Number.isInteger(m.height) ? 0 : 1) + ' px']]),
    ].map(([label, n]) => `<span>${label}<strong>${n}</strong></span>`).join('');
    const width = (detail ? 2020 : 1440) * inputs[i].readUInt32BE(16) / widest;
    return `<article style="--key:${palette[i]}"><div><h2>${caption}</h2>
      <div class="metrics">${summary}</div></div>
      <figure><img alt="" style="width:${width}px" src="data:image/png;base64,${inputs[i].toString('base64')}"></figure>
    </article>`;
  }).join('');
  const title = detail ? 'A closer look at site preparation' : 'One school schedule, two compact layouts';
  const caption = detail
    ? '<b>Site preparation</b> &nbsp; The first 620 px of each chart, enlarged at the same scale.'
    : '<b>Fictional California public school</b> &nbsp; 30 activities · 5 sections · 1,440 px chart width · identical dates, fonts and styling.';
  return header(detail ? 'DETAIL' : 'COMPARISON', 'SUMMER 2027 &nbsp; / &nbsp; FICTIONAL PROJECT', title)
    + `<main class="${detail ? 'closeup' : ''}">${cards}</main><footer><p>${caption}</p><p>${site ? 'Counts cover the six activities in this section.' : 'Counts cover the whole schedule.'}
      Overlaps use browser bounding boxes and exclude text on its own bar.</p></footer>`;
}

const time = ms => ms == null ? '—' : fmt(ms, ms < 1 ? 3 : 2);
function performanceChart() {
  const [original, fixed] = versions.map(v => json(`bench-${v}.json`).results);
  const rows = original.map(a => [a, fixed.find(b => b.n === a.n)]).sort(([a], [b]) => a.n - b.n);
  if (!rows.length || original.length !== fixed.length || rows.some(([, b]) => !b)
    || new Set(rows.map(([a]) => a.n)).size !== rows.length) throw Error('Unmatched benchmark input');
  const change = (a, b) => {
    if (!number(a.median)) throw Error('A zero baseline has no percentage change');
    return 100 * (number(b.median) / a.median - 1);
  };
  const series = [['layoutMs', 'Layout only'], ['renderMs', 'End-to-end SVG generation']];
  const extent = Math.max(...series.flatMap(([key]) =>
    rows.map(([a,b]) => Math.abs(change(a[key], b[key])))));
  const limit = Math.max(5, 5 * Math.ceil(extent / 5));
  const panels = series.map(([key, title]) => {
    const cells = rows.map(([a,b]) => {
      const pct = change(a[key], b[key]);
      const width = 50 * Math.abs(pct) / limit;
      const colour = pct > 0 ? '#a44b1f' : '#006a63';
      const sign = pct < 0 ? '−' : '+';
      const pctText = Math.abs(pct) < 0.05 ? '0.0%' : sign + fmt(Math.abs(pct), 1) + '%';
      return `<div class="line data"><span>${fmt(a.n)}</span>
        <span>${time(a[key].median)}</span><span>${time(a[key].p95)}</span>
        <span>${time(b[key].median)}</span><span>${time(b[key].p95)}</span>
        <div class="delta"><div class="track"><i style="background:${colour};width:${width}%;
          ${pct < 0 ? 'right' : 'left'}:50%"></i></div><strong style="color:${colour}">${pctText}</strong></div>
      </div>`;
    }).join('');
    return `<article style="--key:#226675"><h2>${title}</h2>
      <div class="line names"><span>Tasks</span><span>Before · ms</span>
        <span>After · ms</span><span>Median change</span></div>
      <div class="line sub"><span></span><span>Median</span><span>p95</span>
        <span>Median</span><span>p95</span><span>← Faster &nbsp; | &nbsp; Slower →</span></div>
      ${cells}</article>`;
  }).join('');
  return header('BENCHMARK', 'NODE.JS &nbsp; / &nbsp; SYNTHETIC SCHEDULES', 'Compact mode rendering time by task count')
    + `<main>${panels}</main><footer>
      <p><b>Before</b> &nbsp; Original Mermaid &nbsp; &nbsp; · &nbsp; &nbsp; <b>After</b> &nbsp; Collision-aware layout
      &nbsp; &nbsp; · &nbsp; &nbsp; Lower times are faster. Both panels use the same inputs.</p>
      <p>Bars show the change in median time from the original. Both scales run from −${fmt(limit)}% to +${fmt(limit)}%, centred on zero. p95 is the 95th percentile.</p>
    </footer>`;
}

const browser = await chromium.launch({
  executablePath: process.env.GANTT_CHROME,
  headless: true,
});
try {
  const page = await browser.newPage({ viewport: { width: 3000, height: 720 }, deviceScaleFactor: 1 });
  await page.route('**/*', route => route.abort());
  const outputs = { comparison: () => montage(false), detail: () => montage(true), performance: performanceChart };
  const selected = process.argv.slice(2);
  for (const name of selected.length ? selected : Object.keys(outputs)) {
    if (!Object.hasOwn(outputs, name)) throw Error('Expected comparison, detail or performance');
    await page.setContent(`<!doctype html><meta charset="utf-8"><style>${css}</style>${outputs[name]()}`);
    const height = await page.evaluate(async () => {
      await Promise.all([...document.images].map(i => i.decode()));
      await document.fonts.ready;
      for (const node of document.querySelectorAll('body, article, .metrics span, .line span, .delta strong')) {
        if (node.scrollWidth > node.clientWidth + 1) throw Error('Graphic overflows: ' + node.tagName);
      }
      return document.body.offsetHeight;
    });
    await page.screenshot({path: `${root}/${name}.png`, fullPage: true});
    console.log(name, 3000, height);
  }
} finally {
  await browser.close();
}
