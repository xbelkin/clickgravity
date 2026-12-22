<div align="center">

<p>
  <img src="docs/assets/en/banner.svg" alt="ClickGravity v2.2.1 — Zero-Dependency, Zero-Debugger MCP Browser Bridge" width="100%" />
</p>

<h3>Control your real, already logged-in browser from any MCP AI client — zero <code>chrome.debugger</code>, zero npm dependencies.</h3>

<p>
  <a href="https://github.com/xbelkin/clickgravity/releases/latest"><img src="https://img.shields.io/badge/Release-v2.2.1-8b5cf6?style=flat-square" alt="ClickGravity Release v2.2.1" /></a>
  <img src="https://img.shields.io/badge/Dependencies-0%20Deps%20%C2%B7%20%3C1MB-10b981?style=flat-square" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/Browsers-Chrome%20%C2%B7%20Opera%20%C2%B7%20Brave%20%C2%B7%20Edge%20%C2%B7%20Firefox-38bdf8?style=flat-square" alt="Supported Browsers" />
  <img src="https://img.shields.io/badge/MV3-Zero%20Debugger-06b6d4?style=flat-square" alt="Manifest V3 Zero Debugger" />
  <img src="https://img.shields.io/badge/MCP-22%20Tools-f59e0b?style=flat-square" alt="22 MCP Tools" />
  <img src="https://img.shields.io/badge/Node.js-%E2%89%A520-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js >= 20" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-94a3b8?style=flat-square" alt="MIT License" /></a>
</p>

<p>
  <strong>English</strong> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="AI_SETUP.md">AI Auto-Install</a> ·
  <a href="skill/SKILL.md">Agent Skill</a> ·
  <a href="SECURITY.md">Security</a>
</p>

<p>
  <a href="#one-prompt-ai-install">AI Install</a> ·
  <a href="#how-clickgravity-compares">Comparison</a> ·
  <a href="#whats-new-in-v221">Features</a> ·
  <a href="#hard-security-boundaries">Security</a> ·
  <a href="#quick-start">Quick Start</a> ·
  <a href="#all-22-structured-mcp-tools">22 Tools</a> ·
  <a href="#faq">FAQ</a>
</p>

</div>

---

**ClickGravity** is an open-source, zero-dependency Manifest V3 browser extension and local MCP server (`antigravity-chrome`) that lets **Antigravity**, **Claude Desktop**, **Cursor**, **Codex**, and any other **Model Context Protocol (MCP)** client safely operate your **real, already logged-in** desktop browser — **Chrome, Opera, Brave, Edge, and Firefox** — without launching a blank headless browser, re-logging into accounts, triggering the `chrome.debugger` banner, or installing third-party npm packages.

> Forked and substantially evolved from [AIFansX/Antigravity-Chrome](https://github.com/AIFansX/Antigravity-Chrome) under the **MIT License**, combining visual polish and ergonomics inspired by `browser-use`, `Claude in Chrome`, and `Playwright MCP` while keeping strict zero-dependency, zero-debugger security boundaries.

---

## One-Prompt AI Install

Copy and paste this prompt into Antigravity, Claude, Cursor, or Codex to install ClickGravity automatically:

```text
Follow https://github.com/xbelkin/clickgravity/blob/main/AI_SETUP.md to install ClickGravity (zero npm install), run npm test, configure the MCP server and optional Agent Skill, and give me the exact extension folder path and Pairing Token.
```

*(Prefer manual setup? Jump to [Quick Start](#quick-start).)*

---

## How ClickGravity Compares

| Feature | **ClickGravity v2.2.1** | Playwright MCP | Chrome DevTools MCP | Browser-Use | Antigravity-Chrome (upstream) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Works in your real, logged-in tabs** | Yes | No (isolated profile by default) | Requires debug port / restart | Usually Playwright | Yes |
| **Zero `chrome.debugger` / CDP banner** | **Yes** (pure MV3 `scripting`) | No (CDP) | No (CDP) | No (CDP) | Yes |
| **Supported browsers** | **Chrome, Opera, Brave, Edge, Firefox (MV3)** | Chromium, Firefox, WebKit | Chrome / Chromium | Chromium | Chrome (Chromium) |
| **Runtime npm dependencies** | **0** (Node.js ≥ 20 only) | Many | Many | Python + Playwright | 0 |
| **Soft Pause / Human Takeover (CAPTCHA/2FA)** | **Yes** (no MCP disconnect) | Manual | Manual | Limited | Stop only |
| **Set-of-Mark (`annotate: true`)** | **Yes** (70 ms temporary badges) | No | No | Optional | No |
| **Visual AI cursor & selectable HUD styles** | **4 cursors, 3 HUDs, 12 palettes (incl. Opera GX)** | None | None | Highlight only | Static border |
| **Enhanced DOM (`iframe`, Shadow DOM, ARIA, `[occluded]`)** | **Yes** | Via accessibility tree | Via CDP | Partial | Basic DOM |
| **Built-in UI languages** | **RU / EN / ZH** (default RU) | EN | EN | EN | ZH / EN |

---

## What's New in v2.2.1

- **Dynamic Notch / Obsidian Graphite UI:** Side panel and on-page HUD share one sleek dark aesthetic with instant accent synchronization.
- **4 AI Cursor Shapes:** `classic` (arrow + Figma-style `AI` pill), `halo` (soft neon glow), `ghost` (outlined neon arrow), and `reticle` (4-corner tactical crosshair) — paired with smooth glide, target highlight ring, and click ripple.
- **12 Synced Color Palettes (incl. 4 Opera GX Neons):** Violet, Blue, Teal, Green, Orange, Red, Pink, Graphite, plus dedicated Opera GX row — **GX Crimson** (`gx_crimson`), **GX Vapor** (`gx_vapor`), **GX Subzero** (`gx_subzero`), and **GX Acid** (`gx_acid`).
- **3 Selectable HUD Styles:**
  - **A · Dynamic Notch (`notch`)** — top-edge island with smooth shoulders and segmented workflow progress.
  - **C · Instrument Strip (`instrument`)** — bottom monospace telemetry strip with a 6-segment LED bar.
  - **D · Corner Widget (`corner`)** — compact bottom-right card with progress ring.
- **Soft Pause / Resume Takeover:** Pause AI actions directly from the HUD or side panel without dropping the WebSocket MCP connection — solve a CAPTCHA, complete 2FA, or inspect a form, then resume. `Esc` remains the instant emergency Kill Switch.
- **Set-of-Mark Screenshots (`annotate: true`):** `browser_screenshot({ annotate: true })` briefly draws crisp numbered element badges (`e1`, `e2`, ...) for ~70 ms, captures the frame, and immediately removes them.
- **Enhanced DOM & Form Engine:**
  - Same-origin `iframe` and open `Shadow DOM` traversal.
  - Custom hidden `<input type="radio">` / `<input type="checkbox">` (Tailwind `sr-only`, Next.js, MUI) handled through visible `<label>` proxies.
  - Non-spam clickable card detection (`div`/`li` with `cursor: pointer`).
  - Occlusion checks via `elementFromPoint` (`[occluded]` warning in compact snapshots).
  - ARIA custom dropdown selection (`combobox` / `listbox`) in `browser_select`.
- **CG Monogram Icon Generator:** Zero-dependency PNG icon generator (`npm run generate:icons`).
- **Full Localization (`RU | EN | ZH`):** Instant language switcher in the side panel header.

---

## Hard Security Boundaries

- **Zero third-party runtime dependencies:** No `dependencies` field in `package.json` — pure Node.js ≥ 20.
- **No high-risk browser permissions:** Never requests `debugger`, `cookies`, `history`, `bookmarks`, `downloads`, `nativeMessaging`, `management`, or `userScripts`.
- **Localhost-only WebSocket bridge (`127.0.0.1`):** Strictly validates `Host` (blocks DNS rebinding), `Origin` (`chrome-extension://` or `moz-extension://`), rejects query-string tokens, requires a 256-bit `Pairing Token`, and supports pinning via `CHROME_MCP_EXTENSION_ID` (comma-separated for multi-browser setups).
- **Safe URL & protocol filtering:** Blocks `javascript:`, `file://`, `chrome://`, `chrome-extension://`, `data:`, and `about:blank` in tool calls; zero `eval`, `new Function`, or `child_process`.
- **Built-in guardrails:** Control modes (`Full control` / `Confirm actions` / `Read-only`), Domain Denylist / Allowlist, Payment & Checkout Guard, and automatic password redaction in local audit logs.

---

## Quick Start

> **Requirements:** Node.js ≥ 20 and Chrome, Opera, Brave, Edge, or Firefox. **Do not run `npm install`** — ClickGravity has zero runtime dependencies.

### 1. Clone & Verify

```bash
git clone https://github.com/xbelkin/clickgravity.git
cd clickgravity
npm test
node server/index.mjs --print-token
```

Copy the printed 64-character `Pairing Token` (saved locally at `~/.antigravity-chrome/pairing-token` with `0600` permissions).

### 2. Load the Extension

- **Chrome / Opera / Brave / Edge:**
  1. Open `chrome://extensions` (or `opera://extensions`, `brave://extensions`, `edge://extensions`).
  2. Enable **Developer mode** → **Load unpacked** → select the `extension/` directory.
- **Firefox (Manifest V3):**
  1. Build the Firefox package:
     ```bash
     npm run build:firefox
     ```
     *(Pre-built archive is also attached to [Releases](https://github.com/xbelkin/clickgravity/releases/latest).)*
  2. **Quick test:** open `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on** → pick `dist/firefox/manifest.json`.
  3. **Permanent install in release Firefox:** sign the `.zip` for free on `addons.mozilla.org` as **Unlisted** (*On your own*) and install the resulting `.xpi`, or use **Firefox Developer Edition**.
  4. Open the **ClickGravity** sidebar and grant host permissions once (required by Firefox MV3).

### 3. Configure Your MCP Client

Add `antigravity-chrome` to your MCP client config (e.g., `~/.gemini/config/mcp_config.json` for Antigravity, `claude_desktop_config.json` for Claude Desktop, or `.cursor/mcp.json` for Cursor):

```json
{
  "mcpServers": {
    "antigravity-chrome": {
      "command": "node",
      "args": ["/absolute/path/to/clickgravity/server/index.mjs"],
      "env": {
        "CHROME_MCP_PORT": "18765"
      }
    }
  }
}
```

*(Optional hardening: pin your extension ID(s) with `"CHROME_MCP_EXTENSION_ID": "<chromeOrOperaId>,<firefoxUuid>"`.)*

### 4. Connect

Restart/refresh your MCP client, open the **ClickGravity** side panel in your browser, paste the **Pairing Token**, and click **Connect MCP**. Choose your HUD style (**A**, **C**, or **D**), cursor shape, and accent palette.

### 5. Optional: Install the Agent Skill (`SKILL.md`)

Copy [`skill/SKILL.md`](skill/SKILL.md) to your agent's skills directory (e.g., `~/.gemini/config/skills/antigravity-chrome/SKILL.md`) to teach your AI client to save 65%–85% of context tokens using `browser_run_workflow`, compact scoped snapshots, Set-of-Mark, and `browser_batch_read`.

---

## All 22 Structured MCP Tools

| Category | Tools |
| :--- | :--- |
| **Status & Tabs (5)** | `browser_status`, `browser_list_tabs`, `browser_open_tab`, `browser_switch_tab`, `browser_close_tab` |
| **Navigation (4)** | `browser_navigate`, `browser_go_back`, `browser_go_forward`, `browser_reload` |
| **Inspection & Reading (4)** | `browser_snapshot`, `browser_read_page`, `browser_screenshot`, `browser_wait_for` |
| **Interaction & Forms (7)** | `browser_click`, `browser_type`, `browser_fill_form`, `browser_select`, `browser_press_key`, `browser_hover`, `browser_scroll` |
| **Token-Saving Batch (2)** | `browser_run_workflow`, `browser_batch_read` |

---

## FAQ

**Can Claude Desktop, Cursor, or Antigravity control my logged-in Opera or Firefox browser?**
Yes. ClickGravity runs inside your existing Chrome, Opera, Brave, Edge, or Firefox profile as a standard Manifest V3 extension and connects over `127.0.0.1` to your MCP client — keeping all cookies, sessions, extensions, and VPN settings untouched without restarting the browser with debug flags.

**Why avoid `chrome.debugger` / CDP?**
Attaching `chrome.debugger` triggers a persistent browser warning bar, grants broad low-level access to cookies and network traffic, often collides with anti-bot checks, and doesn't work uniformly across Opera Neon / Firefox. ClickGravity uses standard MV3 `scripting` + `tabGroups` APIs instead.

**How does ClickGravity differ from Antigravity-Chrome?**
ClickGravity is an active MIT fork of `AIFansX/Antigravity-Chrome` that adds Firefox MV3 support, the Dynamic Notch / Obsidian Graphite UI, 4 AI cursor shapes, 12 synced palettes (including 4 Opera GX neons), 3 selectable HUD styles, Soft Pause/Resume takeover, Set-of-Mark annotated screenshots (`annotate: true`), same-origin `iframe` / Shadow DOM / hidden `<label>` / ARIA `combobox` / `[occluded]` DOM improvements, and full `RU / EN / ZH` localization.

**How do I install the Agent Skill (`SKILL.md`) to cut token usage?**
Copy `skill/SKILL.md` into your MCP client's skills folder (for Antigravity: `~/.gemini/config/skills/antigravity-chrome/SKILL.md`). It guides the agent to combine steps into `browser_run_workflow`, use `browser_snapshot({ compact: true, selector })`, batch-read URLs with `browser_batch_read`, and respect Soft Pause and security guardrails.

**Does ClickGravity send any data to external servers?**
No. There is zero telemetry, zero cloud relay, and zero third-party runtime packages. All communication stays strictly on `127.0.0.1` between your browser extension and your local MCP server process.

---

## License & Acknowledgments

Released under the **MIT License** — see [LICENSE](LICENSE).

- Original upstream project: [AIFansX/Antigravity-Chrome](https://github.com/AIFansX/Antigravity-Chrome) — `Copyright (c) 2026 Chrome MCP Pilot Contributors`
- ClickGravity v2.x enhancements: `Copyright (c) 2026 Aleksei Belkin`
