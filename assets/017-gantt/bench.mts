// Stage at packages/conformance/bench.mts in each checkout. Use the pinned source exports.
// node --expose-gc --conditions=mermaid-source --import tsx packages/conformance/bench.mts OUT.json
import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { createMermaid } from 'mermaid';
import { createTheme, loadTheme } from '@mermaid-js/core/theme';
import { tableMeasurer } from '@mermaid-js/core/text';
import { layoutGantt, parseGantt, type GanttLayout } from '@mermaid-js/diagram-gantt/testing';
import type { ResolvedConfig } from '@mermaid-js/core/config';

process.env.TZ = 'UTC';
const now = Date.UTC(2027, 0, 1, 12);
const gantt = { useWidth: 1440, fontSize: 11, displayMode: 'compact' } as const;
const limits = { maxSourceLength: 500_000, maxOutputLength: 12_000_000 };
const sizes = [10, 50, 100, 250, 500, 1000, 5000];
const repetitions = 21;
const warmups = 5;
const file = process.argv[2];
assert(file, 'Provide a results file');
assert(global.gc, 'Pass --expose-gc');
const gc = global.gc;
const theme = createTheme(await loadTheme('classic'));
const api = createMermaid();
api.initialize({ deterministic: true, theme: 'classic', gantt, limits });
const ctx = {
  config: { gantt } as unknown as ResolvedConfig,
  now, theme, measurer: tableMeasurer,
  warn: (w: unknown) => { throw new Error(JSON.stringify(w)); },
};

function schedule(n: number) {
  const activities = [
    'Temporary fencing', 'Utility locating', 'Survey and layout', 'Demolition',
    'Underground plumbing installation', 'Electrical conduit installation',
    'Bedding and backfill', 'Concrete placement', 'Form removal', 'Final inspections',
  ];
  const lines = ['gantt', 'title School site work', 'dateFormat YYYY-MM-DD'];
  for (let i = 0; i < n; i++) {
    const local = i % 100;
    if (!local) lines.push('section Area ' + (1 + Math.floor(i / 100)));
    const day = Math.floor(local * 0.8); // simultaneous starts, repeated on each site area
    const date = new Date(Date.UTC(2027, 3, 1 + day)).toISOString().slice(0, 10);
    const days = local % 10 === 9 ? 5 : 1 + (local % 3);
    lines.push(activities[local % activities.length] + ' ' + (i + 1) + ' :t' + i + ', ' + date + ', ' + days + 'd');
  }
  return lines.join('\n') + '\n';
}

// Single-line ordinary bars only. On this fixed pitch labels overlap their own row vertically
// and never a different row. Count positive-area intersections once, using half-open x spans.
// Ends precede starts at equal x. Skip only a label's own bar, never another task's bar.
function count(layout: GanttLayout) {
  type Edge = { x: number; task: number; label: boolean; start: boolean };
  const byRow = new Map<number, Edge[]>();
  let labelLabel = 0;
  let labelBar = 0;
  for (const b of layout.bars) {
    assert.equal(b.kind, 'bar');
    assert(b.width > 0 && b.height > 0);
    const t = b.label;
    const w = t.text.width;
    const top = t.y - t.text.baseline;
    assert(t.text.lines.length === 1 && w > 0 && top >= b.y && top + t.text.height <= b.y + b.height);
    const left = t.x - ({ start: 0, middle: w / 2, end: w })[t.anchor];
    const edges = byRow.get(b.y) ?? [];
    function add(l: number, r: number, label: boolean) {
      edges.push({ x: l, task: b.task, label, start: true }, { x: r, task: b.task, label, start: false });
    }
    add(left, left + w, true);
    add(b.x, b.x + b.width, false);
    byRow.set(b.y, edges);
  }
  for (const edges of byRow.values()) {
    const bars = new Set<number>();
    const labels = new Set<number>();
    edges.sort((a, b) => a.x - b.x || Number(a.start) - Number(b.start));
    for (const e of edges) {
      const own = e.label ? labels : bars;
      const other = e.label ? bars : labels;
      if (!e.start) {
        own.delete(e.task);
        continue;
      }
      if (e.label) labelLabel += labels.size;
      labelBar += other.size - Number(other.has(e.task));
      own.add(e.task);
    }
  }
  assert.equal(byRow.size, layout.rows);
  return { labelLabel, labelBar, collisions: labelLabel + labelBar };
}

function summary(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  return { median: sorted[Math.floor(sorted.length / 2)]!, p95: sorted[Math.ceil(0.95 * sorted.length) - 1]! };
}
const mib = 1024 ** 2;
const digest = (s: string) => createHash('sha256').update(s).digest('hex');

async function run(n: number) {
  const source = schedule(n);
  const sourceSha256 = digest(source);
  const parsed = parseGantt(source);
  assert(!parsed.diagnostics.some(d => d.severity === 'error'), 'Parse failed');
  assert.equal(parsed.model.tasks.length, n);
  const lay = () => layoutGantt(parsed.model, ctx);
  const render = () => api.render('bench', source, { now });
  const geometry = (() => {
    const l = lay();
    assert(l.compact && l.width === gantt.useWidth && l.bars.length === n);
    return { rows: l.rows, height: l.height, width: l.width, ...count(l) };
  })();
  const svgInfo = await (async () => {
    const r = await render();
    assert.equal(r.diagramType, 'gantt');
    assert.equal(r.warnings.length, 0, JSON.stringify(r.warnings));
    assert(r.svg.includes('<svg') && r.svg.includes('taskText'));
    return { svgHeight: r.height, svgWidth: r.width, svgLength: r.svg.length, svgSha256: digest(r.svg) };
  })();

  for (let i = 0; i < warmups; i++) {
    lay();
    await render();
  }
  gc();
  function layoutSample() {
    const start = performance.now();
    const result = lay();
    const elapsed = performance.now() - start;
    assert.equal(result.rows, geometry.rows);
    return elapsed;
  }
  async function renderSample() {
    const start = performance.now();
    const result = await render();
    const elapsed = performance.now() - start;
    assert.equal(result.svg.length, svgInfo.svgLength);
    return elapsed;
  }
  const timings = [];
  for (let i = 0; i < repetitions; i++) {
    timings.push(i % 2
      ? { renderMs: await renderSample(), layoutMs: layoutSample() }
      : { layoutMs: layoutSample(), renderMs: await renderSample() });
  }
  async function memorySample() {
    gc();
    const before = process.memoryUsage().heapUsed;
    const r = await render();
    const after = process.memoryUsage();
    assert.equal(r.svg.length, svgInfo.svgLength);
    return {
      heapUsedMiB: after.heapUsed / mib, rssMiB: after.rss / mib,
      heapDeltaMiB: (after.heapUsed - before) / mib,
    };
  }
  const samples = [];
  for (let i = 0; i < repetitions; i++) samples.push({ ...timings[i]!, ...(await memorySample()) });
  assert.equal(digest((await render()).svg), svgInfo.svgSha256, 'Output changed on a repeat render');
  return {
    n, sourceSha256, sourceLength: source.length, ...geometry, ...svgInfo,
    renderMs: summary(samples.map(s => s.renderMs)),
    layoutMs: summary(samples.map(s => s.layoutMs)),
    heapUsedMiB: summary(samples.map(s => s.heapUsedMiB)),
    rssMiB: summary(samples.map(s => s.rssMiB)),
    heapDeltaMiB: summary(samples.map(s => s.heapDeltaMiB)),
    samples,
  };
}
const method = {
  node: process.version, platform: process.platform, arch: process.arch, timezone: process.env.TZ,
  now, theme: 'classic', deterministic: true, gantt, limits, sizes, warmups, repetitions,
  workload: 'At most 100 tasks per area, 0.8 days between starts rounded down, 1–3 days with every tenth task lasting 5 days. No zero-width bars.',
  timing: 'Warm Node process, alternating layout/render order. Layout includes scheduling from a parsed model. Public render includes SVG generation, not painting. Percentiles are nearest rank. Verification outside timed intervals.',
  memory: 'Separate runs after timing. Force GC immediately before each render. Read Node heap and process RSS at return, retaining the SVG. Heap delta is change since pre-render GC, affected by automatic GC. No peak or retained-allocation claim. RSS includes runtime, other objects and previous workloads.',
  collisions: 'Positive-width pairs of same-row measured labels or label versus a different task rectangle. No own-bar pairs, paint strokes or font substitution.',
};
const results = [];
for (const n of sizes) {
  const row = await run(n);
  results.push(row);
  writeFileSync(file, JSON.stringify({ method, results }, null, 2) + '\n');
  console.log(n, row.renderMs.median, row.layoutMs.median, row.collisions, row.rows);
}
