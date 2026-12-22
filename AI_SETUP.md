# ClickGravity — AI Auto-Install Guide (`AI_SETUP.md`)

> **Для ИИ-агентов (русский):** Выполни 5 шагов ниже строго по порядку. **Не запускай `npm install`** (у проекта ноль сторонних зависимостей) и не перезаписывай существующие MCP-серверы в конфиге пользователя.
>
> **For AI Agents (Antigravity, Claude, Cursor, Codex):** When the user asks you to install **ClickGravity** (`https://github.com/xbelkin/clickgravity`), execute these 5 deterministic steps strictly in order. **Never run `npm install`** (zero runtime dependencies) and **never overwrite existing entries** in the user's MCP config file.

---

## Step 1: Verify Node.js & Clone Repository

1. Confirm `Node.js >= 20` is installed:
   ```bash
   node -v
   ```
2. Choose a permanent local directory (macOS/Linux: `~/clickgravity` or `~/Antigravity-Chrome`; Windows: `D:\clickgravity`) and clone from **this** repository:
   ```bash
   git clone https://github.com/xbelkin/clickgravity.git
   cd clickgravity
   ```
   *Windows PowerShell fallback (if Git is not installed):*
   ```powershell
   Invoke-WebRequest -Uri "https://github.com/xbelkin/clickgravity/archive/refs/heads/main.zip" -OutFile "clickgravity.zip"
   Expand-Archive -Path "clickgravity.zip" -DestinationPath "D:\" -Force
   Rename-Item "D:\clickgravity-main" "clickgravity"
   ```

## Step 2: Run Zero-Dependency & Security Self-Test

```bash
npm test
```

Confirm all tests pass (`fail 0`) before proceeding.

## Step 3: Generate / Print the Local 256-bit Pairing Token

```bash
node server/index.mjs --print-token
```

This creates (if missing) and prints the 64-character hex Pairing Token stored with `0600` permissions at `~/.antigravity-chrome/pairing-token`.

## Step 4: Merge MCP Server Config (& Optional Agent Skill)

1. Read the user's MCP client config without removing any existing servers:
   - **Antigravity:** `~/.gemini/config/mcp_config.json`
   - **Claude Desktop (macOS):** `~/Library/Application Support/Claude/claude_desktop_config.json`
   - **Claude Desktop (Windows):** `%APPDATA%\Claude\claude_desktop_config.json`
   - **Cursor:** `~/.cursor/mcp.json` (or workspace `.cursor/mcp.json`)

   Add or update only the `antigravity-chrome` entry (use forward slashes `/` on Windows):
   ```json
   {
     "mcpServers": {
       "antigravity-chrome": {
         "command": "node",
         "args": ["<ABSOLUTE_PATH_TO_REPO>/server/index.mjs"],
         "env": {
           "CHROME_MCP_PORT": "18765"
         }
       }
     }
   }
   ```
2. **Optional (recommended):** Copy `skill/SKILL.md` into the client's skills directory (for Antigravity: `~/.gemini/config/skills/antigravity-chrome/SKILL.md`) so the agent automatically uses token-saving workflows, compact scoped snapshots, Set-of-Mark, and Soft Pause discipline.
3. **If the user wants Firefox:** build the Firefox MV3 package now:
   ```bash
   npm run build:firefox
   ```

## Step 5: Deliver the Final Manual Browser Steps to the User

Output clearly:
1. The exact absolute path to the extension to load:
   - **Chrome / Opera / Brave / Edge:** `<ABSOLUTE_PATH_TO_REPO>/extension`
   - **Firefox (MV3):** `<ABSOLUTE_PATH_TO_REPO>/dist/firefox/manifest.json` (temporary add-on via `about:debugging#/runtime/this-firefox`), or advise signing the `.zip` as *Unlisted* on `addons.mozilla.org` for permanent installation in release Firefox.
2. The 64-character **Pairing Token** from Step 3.
3. Brief 3-step user checklist:
   1. Load the unpacked extension in `chrome://extensions` / `opera://extensions` / `brave://extensions` / `edge://extensions` (enable **Developer mode** → **Load unpacked**) or in Firefox `about:debugging#/runtime/this-firefox` (and click **Grant site access** inside the ClickGravity sidebar once).
   2. Refresh/restart the MCP client.
   3. Open the **ClickGravity** side panel, paste the **Pairing Token**, and click **Connect MCP** (green status dot = connected).
4. **Optional hardening:** Ask the user to send back their browser extension ID (32-char ID on Chromium, or the bare `<uuid>` Internal UUID on Firefox) so you can pin it via `"CHROME_MCP_EXTENSION_ID"` (comma-separated when using multiple browsers simultaneously; leading `chrome-extension://` or `moz-extension://` prefixes are also stripped automatically if pasted).
