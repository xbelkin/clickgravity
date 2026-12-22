/**
 * Reproducible zero-dependency Token & Context Payload Benchmark
 * for Antigravity-Chrome (Net.Coffee 优化版).
 *
 * Run locally: node scripts/bench-tokens.mjs
 */

const BASE_HISTORY_TOKENS = 15_000;
const CHARS_PER_TOKEN = 4; // conservative ASCII/JSON estimate
const SCREENSHOT_TOKENS = 1_600; // typical compressed viewport image budget

function buildFixtureElements(count = 80) {
  return Array.from({ length: count }, (_, i) => ({
    ref: `e${i + 1}`,
    tag: i % 3 === 0 ? "a" : i % 3 === 1 ? "button" : "input",
    role: i % 3 === 0 ? "link" : i % 3 === 1 ? "button" : "input",
    name: `Action Item ${i + 1}`,
    ...(i % 3 === 2 ? { type: "text" } : {}),
    ...(i % 3 === 0 ? { href: `https://example.com/path/item-${i + 1}` } : {}),
    rect: { x: 120, y: 40 + i * 36, w: 180, h: 32 },
  }));
}

function formatCompactSnapshot(elements, scope) {
  const lines = [
    "[UNTRUSTED_PAGE_SNAPSHOT]",
    "Title: Enterprise Console",
    "URL: https://console.example.com/app",
    `Scope: ${scope} | Elements: ${elements.length} | ScrollY: 0/2400`,
    "Headings: h1: Console",
  ];
  for (const e of elements) {
    const kind = e.type ? `${e.tag}(${e.type})` : e.tag;
    const href = e.href ? ` -> ${e.href}` : "";
    lines.push(`[${e.ref}] ${kind} "${e.name}"${href}`);
  }
  return lines.join("\n");
}

function estimateCumulativeContext({ turns, perTurnToolTokens, baseHistory = BASE_HISTORY_TOKENS }) {
  let total = 0;
  let runningHistory = baseHistory;
  for (let i = 0; i < turns; i += 1) {
    total += runningHistory;
    runningHistory += perTurnToolTokens;
  }
  return total;
}

const elements = buildFixtureElements(80);
const fullJson = JSON.stringify(
  {
    title: "Enterprise Console",
    url: "https://console.example.com/app",
    viewport: { width: 1440, height: 900 },
    scroll: { x: 0, y: 0, maxY: 2400 },
    headings: ["h1: Console"],
    elementCount: elements.length,
    elements,
  },
  null,
  2
);
const compactFull = formatCompactSnapshot(elements, "document");
const compactScoped = formatCompactSnapshot(elements.slice(0, 25), "main");

const fullSnapTokens = Math.round(fullJson.length / CHARS_PER_TOKEN);
const compactFullTokens = Math.round(compactFull.length / CHARS_PER_TOKEN);
const compactScopedTokens = Math.round(compactScoped.length / CHARS_PER_TOKEN);

// 6-step workflow comparison (navigate -> snapshot -> fill -> click -> wait -> read)
const traditionalThroughput =
  estimateCumulativeContext({ turns: 6, perTurnToolTokens: Math.round((fullSnapTokens + SCREENSHOT_TOKENS) / 2) }) +
  fullSnapTokens +
  SCREENSHOT_TOKENS * 2;
const singleStepCompactThroughput =
  estimateCumulativeContext({ turns: 6, perTurnToolTokens: compactScopedTokens }) + compactScopedTokens;
const optimizedWorkflowThroughput = BASE_HISTORY_TOKENS + compactScopedTokens + 700;

const pct = (a, b) => `${Math.round((1 - a / b) * 100)}%`;

console.log("=== Antigravity-Chrome (Net.Coffee 优化版) · Token Benchmark ===");
console.log(`Fixture: 80 interactive elements | 6-step workflow | Base history: ${BASE_HISTORY_TOKENS.toLocaleString()} tokens\n`);

console.log("[1] Single Snapshot Payload:");
console.log(`  - Full JSON snapshot       : ${fullJson.length.toLocaleString()} chars (~${fullSnapTokens.toLocaleString()} tokens)`);
console.log(`  - compact: true (full)     : ${compactFull.length.toLocaleString()} chars (~${compactFullTokens.toLocaleString()} tokens)  [-${pct(compactFull.length, fullJson.length)}]`);
console.log(`  - selector + compact (main): ${compactScoped.length.toLocaleString()} chars (~${compactScopedTokens.toLocaleString()} tokens)  [-${pct(compactScoped.length, fullJson.length)}]\n`);

console.log("[2] 6-Step Multi-Turn Context Throughput (Universal across Antigravity / Codex / Claude Desktop / Cursor):");
console.log(`  - Traditional step-by-step (6 turns, full JSON + screenshots): ~${traditionalThroughput.toLocaleString()} tokens`);
console.log(`  - Single-step compact mode (6 turns, no workflow)            : ~${singleStepCompactThroughput.toLocaleString()} tokens`);
console.log(`  - Antigravity-Chrome (Net.Coffee 优化版, 1 turn workflow)    : ~${optimizedWorkflowThroughput.toLocaleString()} tokens  [-${pct(optimizedWorkflowThroughput, traditionalThroughput)}]`);
