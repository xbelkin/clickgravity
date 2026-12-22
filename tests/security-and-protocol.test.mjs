import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { createMcpMessageHandler } from "../server/index.mjs";
import { TOOL_DEFINITIONS, assertSafeHttpUrl, validateToolCall } from "../server/tools-schema.mjs";
import { ExtensionBridge, validateUpgradeHeaders } from "../server/ws-bridge.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function makeMaskedClientFrame(text) {
  const payload = Buffer.from(text, "utf8");
  const mask = crypto.randomBytes(4);
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(6);
    header[0] = 0x81; // FIN + text
    header[1] = 0x80 | len;
    mask.copy(header, 2);
  } else {
    header = Buffer.alloc(8);
    header[0] = 0x81;
    header[1] = 0x80 | 126;
    header.writeUInt16BE(len, 2);
    mask.copy(header, 4);
  }
  const masked = Buffer.alloc(len);
  for (let i = 0; i < len; i += 1) {
    masked[i] = payload[i] ^ mask[i & 3];
  }
  return Buffer.concat([header, masked]);
}

function decodeServerFrames(buf) {
  const frames = [];
  let offset = 0;
  while (offset + 2 <= buf.length) {
    const opcode = buf[offset] & 0x0f;
    let len = buf[offset + 1] & 0x7f;
    let pos = offset + 2;
    if (len === 126) {
      if (pos + 2 > buf.length) break;
      len = buf.readUInt16BE(pos);
      pos += 2;
    } else if (len === 127) {
      if (pos + 8 > buf.length) break;
      len = Number(buf.readBigUInt64BE(pos));
      pos += 8;
    }
    if (pos + len > buf.length) break;
    const payload = buf.subarray(pos, pos + len);
    frames.push({ opcode, text: opcode === 0x1 ? payload.toString("utf8") : "" });
    offset = pos + len;
  }
  return { frames, remaining: buf.subarray(offset) };
}

function openRawUpgrade({ port, host, origin, urlPath = "/bridge" }) {
  return new Promise((resolve, reject) => {
    const key = crypto.randomBytes(16).toString("base64");
    const req = http.request({
      hostname: "127.0.0.1",
      port,
      path: urlPath,
      method: "GET",
      headers: {
        Host: host ?? `127.0.0.1:${port}`,
        ...(origin !== undefined ? { Origin: origin } : {}),
        Connection: "Upgrade",
        Upgrade: "websocket",
        "Sec-WebSocket-Version": "13",
        "Sec-WebSocket-Key": key,
      },
    });
    req.on("upgrade", (res, socket, head) => {
      resolve({ upgraded: true, statusCode: res.statusCode, socket, head });
    });
    req.on("response", (res) => {
      let body = "";
      res.on("data", (c) => {
        body += c.toString("utf8");
      });
      res.on("end", () => resolve({ upgraded: false, statusCode: res.statusCode, body }));
    });
    req.on("error", reject);
    req.end();
  });
}

test("Security: blocks DNS rebinding, web page CSRF origins, wrong extension ID, and query tokens", () => {
  const port = 18765;
  const validExtId = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
  const otherExtId = "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";

  // 1. DNS Rebinding host attack
  const dnsRebind = validateUpgradeHeaders(
    {
      url: "/bridge",
      headers: {
        host: "evil.attacker.com:18765",
        origin: `chrome-extension://${validExtId}`,
        upgrade: "websocket",
        "sec-websocket-key": "abc123",
      },
    },
    { port }
  );
  assert.equal(dnsRebind.ok, false);
  assert.equal(dnsRebind.status, 403);

  // 2. Malicious web page Origin (CSWSH / CSRF)
  for (const badOrigin of ["https://evil.com", "http://127.0.0.1:3000", "null", ""]) {
    const res = validateUpgradeHeaders(
      {
        url: "/bridge",
        headers: {
          host: `127.0.0.1:${port}`,
          origin: badOrigin,
          upgrade: "websocket",
          "sec-websocket-key": "abc123",
        },
      },
      { port }
    );
    assert.equal(res.ok, false, `Expected origin "${badOrigin}" to be rejected`);
    assert.equal(res.status, 403);
  }

  // 3. Query string token disallowed
  const queryAttempt = validateUpgradeHeaders(
    {
      url: "/bridge?token=leaked",
      headers: {
        host: `127.0.0.1:${port}`,
        origin: `chrome-extension://${validExtId}`,
        upgrade: "websocket",
        "sec-websocket-key": "abc123",
      },
    },
    { port }
  );
  assert.equal(queryAttempt.ok, false);
  assert.equal(queryAttempt.status, 400);

  // 4. Pinned extension ID check
  const wrongExt = validateUpgradeHeaders(
    {
      url: "/bridge",
      headers: {
        host: `127.0.0.1:${port}`,
        origin: `chrome-extension://${otherExtId}`,
        upgrade: "websocket",
        "sec-websocket-key": "abc123",
      },
    },
    { port, allowedExtensionId: validExtId }
  );
  assert.equal(wrongExt.ok, false);
  assert.equal(wrongExt.status, 403);

  // 5. Valid upgrade passes
  const good = validateUpgradeHeaders(
    {
      url: "/bridge",
      headers: {
        host: `127.0.0.1:${port}`,
        origin: `chrome-extension://${validExtId}`,
        upgrade: "websocket",
        "sec-websocket-key": "abc123",
      },
    },
    { port, allowedExtensionId: validExtId }
  );
  assert.equal(good.ok, true);
  assert.equal(good.extensionId, validExtId);

  // 6. Firefox moz-extension://<uuid> passes (unpinned and multi-browser comma-separated pin)
  const ffUuid = "550e8400-e29b-41d4-a716-446655440000";
  const ffUnpinned = validateUpgradeHeaders(
    {
      url: "/bridge",
      headers: {
        host: `127.0.0.1:${port}`,
        origin: `moz-extension://${ffUuid}`,
        upgrade: "websocket",
        "sec-websocket-key": "abc123",
      },
    },
    { port }
  );
  assert.equal(ffUnpinned.ok, true);
  assert.equal(ffUnpinned.extensionId, ffUuid);

  const ffMultiPin = validateUpgradeHeaders(
    {
      url: "/bridge",
      headers: {
        host: `127.0.0.1:${port}`,
        origin: `moz-extension://${ffUuid}`,
        upgrade: "websocket",
        "sec-websocket-key": "abc123",
      },
    },
    { port, allowedExtensionId: `${validExtId},${ffUuid}` }
  );
  assert.equal(ffMultiPin.ok, true);
  assert.equal(ffMultiPin.extensionId, ffUuid);

  const prefixedPin = validateUpgradeHeaders(
    {
      url: "/bridge",
      headers: {
        host: `127.0.0.1:${port}`,
        origin: `moz-extension://${ffUuid}`,
        upgrade: "websocket",
        "sec-websocket-key": "abc123",
      },
    },
    { port, allowedExtensionId: `chrome-extension://${validExtId}/, moz-extension://${ffUuid}/` }
  );
  assert.equal(prefixedPin.ok, true);
  assert.equal(prefixedPin.extensionId, ffUuid);

  const chromePrefixedPin = validateUpgradeHeaders(
    {
      url: "/bridge",
      headers: {
        host: `127.0.0.1:${port}`,
        origin: `chrome-extension://${validExtId}`,
        upgrade: "websocket",
        "sec-websocket-key": "abc123",
      },
    },
    { port, allowedExtensionId: `chrome-extension://${validExtId}/, moz-extension://${ffUuid}` }
  );
  assert.equal(chromePrefixedPin.ok, true);
  assert.equal(chromePrefixedPin.extensionId, validExtId);

  const ffBad = validateUpgradeHeaders(
    {
      url: "/bridge",
      headers: {
        host: `127.0.0.1:${port}`,
        origin: "moz-extension://not-a-uuid",
        upgrade: "websocket",
        "sec-websocket-key": "abc123",
      },
    },
    { port }
  );
  assert.equal(ffBad.ok, false);
  assert.equal(ffBad.status, 403);

  // 7. Malformed/empty CHROME_MCP_EXTENSION_ID pins fail closed (403)
  for (const badPin of ["chrome-extension://", "moz-extension:///", " , , "]) {
    const res = validateUpgradeHeaders(
      {
        url: "/bridge",
        headers: {
          host: `127.0.0.1:${port}`,
          origin: `chrome-extension://${validExtId}`,
          upgrade: "websocket",
          "sec-websocket-key": "abc123",
        },
      },
      { port, allowedExtensionId: badPin }
    );
    assert.equal(res.ok, false, `Expected pin "${badPin}" to fail closed`);
    assert.equal(res.status, 403);
  }

  // 8. Malformed WebSocket request URL returns 400 instead of throwing
  const malformedUrl = validateUpgradeHeaders(
    {
      url: "http://[bad/bridge",
      headers: {
        host: `127.0.0.1:${port}`,
        origin: `chrome-extension://${validExtId}`,
        upgrade: "websocket",
        "sec-websocket-key": "abc123",
      },
    },
    { port }
  );
  assert.equal(malformedUrl.ok, false);
  assert.equal(malformedUrl.status, 400);
});

test("Security: blocks javascript:, file://, chrome://, and data: URLs in tool calls", () => {
  const blocked = [
    "javascript:alert(1)",
    "file:///C:/Windows/System32/cmd.exe",
    "chrome://extensions",
    "chrome-extension://aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/sidepanel.html",
    "data:text/html,<script>alert(1)</script>",
    "about:blank",
  ];
  for (const url of blocked) {
    assert.throws(() => assertSafeHttpUrl(url), /Blocked disallowed URL protocol/);
    assert.throws(() => validateToolCall("browser_navigate", { url }), /Blocked disallowed URL protocol/);
    assert.throws(() => validateToolCall("browser_open_tab", { url }), /Blocked disallowed URL protocol/);
    assert.throws(
      () => validateToolCall("browser_run_workflow", { steps: [{ action: "navigate", params: { url } }] }),
      /Blocked disallowed URL protocol/
    );
    assert.throws(
      () => validateToolCall("browser_batch_read", { urls: ["https://example.com", url] }),
      /Blocked disallowed URL protocol/
    );
  }

  assert.equal(assertSafeHttpUrl("https://example.com/login"), "https://example.com/login");
  assert.equal(assertSafeHttpUrl("http://127.0.0.1:3000/app"), "http://127.0.0.1:3000/app");

  // Workflow and batch_read bounds enforcement
  assert.throws(() => validateToolCall("browser_run_workflow", { steps: [] }), /1 to 15/);
  assert.throws(
    () => validateToolCall("browser_run_workflow", { steps: [{ action: "eval_js", params: {} }] }),
    /Unsupported workflow action/
  );
  assert.throws(() => validateToolCall("browser_batch_read", { urls: [] }), /1 to 6/);
});

test("End-to-end: WebSocket auth enforcement and MCP JSON-RPC 2.0 tool execution", async () => {
  const token = crypto.randomBytes(32).toString("hex");
  const validExtId = "abcdefghijklmnopabcdefghijklmnop";
  const bridge = new ExtensionBridge({ port: 0, token, allowedExtensionId: validExtId });
  const port = await bridge.start();

  try {
    // Reject web page origin over real TCP socket
    const webAttempt = await openRawUpgrade({ port, origin: "https://attacker.example" });
    assert.equal(webAttempt.upgraded, false);
    assert.equal(webAttempt.statusCode, 403);

    // Reject wrong pairing token on first frame
    const badAuth = await openRawUpgrade({ port, origin: `chrome-extension://${validExtId}` });
    assert.equal(badAuth.upgraded, true);
    const badReply = await new Promise((resolve) => {
      let buf = badAuth.head || Buffer.alloc(0);
      badAuth.socket.on("data", (chunk) => {
        buf = Buffer.concat([buf, chunk]);
        const { frames } = decodeServerFrames(buf);
        const textFrame = frames.find((f) => f.opcode === 0x1);
        if (textFrame) resolve(JSON.parse(textFrame.text));
      });
      badAuth.socket.write(makeMaskedClientFrame(JSON.stringify({ type: "auth", token: "wrong-token-1234567890" })));
    });
    assert.equal(badReply.type, "auth_error");
    badAuth.socket.destroy();

    // Connect as valid authenticated mock Chrome extension
    const goodConn = await openRawUpgrade({ port, origin: `chrome-extension://${validExtId}` });
    assert.equal(goodConn.upgraded, true);

    let recvBuf = goodConn.head || Buffer.alloc(0);
    let authResolve;
    const authDone = new Promise((r) => {
      authResolve = r;
    });

    goodConn.socket.on("data", (chunk) => {
      recvBuf = Buffer.concat([recvBuf, chunk]);
      const parsed = decodeServerFrames(recvBuf);
      recvBuf = parsed.remaining;
      for (const frame of parsed.frames) {
        if (frame.opcode !== 0x1) continue;
        const msg = JSON.parse(frame.text);
        if (msg.type === "auth_ok") {
          authResolve(msg);
        } else if (msg.type === "request") {
          if (msg.tool === "browser_screenshot") {
            goodConn.socket.write(
              makeMaskedClientFrame(
                JSON.stringify({
                  type: "response",
                  id: msg.id,
                  ok: true,
                  result: {
                    tabId: 42,
                    title: "Login Page",
                    url: "https://example.com/login",
                    mimeType: "image/png",
                    dataBase64: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
                  },
                })
              )
            );
          } else if (msg.tool === "browser_snapshot" && msg.args?.compact) {
            goodConn.socket.write(
              makeMaskedClientFrame(
                JSON.stringify({
                  type: "response",
                  id: msg.id,
                  ok: true,
                  result: {
                    title: "Demo",
                    url: "https://example.com",
                    elementCount: 2,
                    compactText: '[UNTRUSTED_PAGE_SNAPSHOT]\n[e1] input(email) "Email"\n[e2] button "Sign In"',
                  },
                })
              )
            );
          } else {
            goodConn.socket.write(
              makeMaskedClientFrame(
                JSON.stringify({
                  type: "response",
                  id: msg.id,
                  ok: true,
                  result: { ok: true, echoedTool: msg.tool, echoedArgs: msg.args },
                })
              )
            );
          }
        }
      }
    });

    goodConn.socket.write(makeMaskedClientFrame(JSON.stringify({ type: "auth", token, version: "1.0.0" })));
    const authOk = await authDone;
    assert.equal(authOk.type, "auth_ok");

    // Test MCP JSON-RPC handler
    const handleRpc = createMcpMessageHandler({ bridge });

    const initRes = await handleRpc({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-03-26", clientInfo: { name: "test-client", version: "1.0" } },
    });
    assert.equal(initRes.result.serverInfo.name, "antigravity-chrome");

    const listRes = await handleRpc({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} });
    assert.equal(listRes.result.tools.length, TOOL_DEFINITIONS.length);
    assert.equal(listRes.result.tools.some((t) => /eval|exec|shell/i.test(t.name)), false);

    // Test fill_form call round-trip
    const formRes = await handleRpc({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: {
        name: "browser_fill_form",
        arguments: {
          fields: [
            { ref: "e1", value: "alice@example.com" },
            { ref: "e2", value: "s3cr3t-pass" },
          ],
          submitRef: "e3",
        },
      },
    });
    assert.equal(formRes.result.isError, undefined);
    const parsedForm = JSON.parse(formRes.result.content[0].text);
    assert.equal(parsedForm.echoedTool, "browser_fill_form");

    // Test screenshot image block formatting
    const shotRes = await handleRpc({
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: { name: "browser_screenshot", arguments: {} },
    });
    assert.equal(shotRes.result.content[0].type, "image");
    assert.equal(shotRes.result.content[0].mimeType, "image/png");

    // Test compact snapshot text passthrough (zero redundant JSON wrapper)
    const snapRes = await handleRpc({
      jsonrpc: "2.0",
      id: 5,
      method: "tools/call",
      params: { name: "browser_snapshot", arguments: { selector: "main", compact: true } },
    });
    assert.equal(snapRes.result.isError, undefined);
    assert.match(snapRes.result.content[0].text, /^\[UNTRUSTED_PAGE_SNAPSHOT\]/);

    // Test single-turn workflow round-trip (including optional closeTabOnDone)
    const wfRes = await handleRpc({
      jsonrpc: "2.0",
      id: 6,
      method: "tools/call",
      params: {
        name: "browser_run_workflow",
        arguments: {
          closeTabOnDone: true,
          steps: [
            { action: "navigate", params: { url: "https://ip.net.coffee" } },
            { action: "wait_for", params: { delayMs: 300 } },
            { action: "read_page", params: { maxChars: 2000 } },
          ],
        },
      },
    });
    assert.equal(wfRes.result.isError, undefined);
    const parsedWf = JSON.parse(wfRes.result.content[0].text);
    assert.equal(parsedWf.echoedTool, "browser_run_workflow");
    assert.equal(parsedWf.echoedArgs.steps.length, 3);
    assert.equal(parsedWf.echoedArgs.closeTabOnDone, true);

    goodConn.socket.destroy();
  } finally {
    await bridge.stop();
  }
});

test("Regression: superseding WebSocket rejects in-flight pending requests immediately", async () => {
  const token = crypto.randomBytes(32).toString("hex");
  const chromeId = "abcdefghijklmnopabcdefghijklmnop";
  const ffUuid = "550e8400-e29b-41d4-a716-446655440000";
  const bridge = new ExtensionBridge({
    port: 0,
    token,
    allowedExtensionId: `${chromeId},${ffUuid}`,
  });
  const port = await bridge.start();

  const connectAndAuth = async (origin) => {
    const conn = await openRawUpgrade({ port, origin });
    assert.equal(conn.upgraded, true);
    let buf = conn.head || Buffer.alloc(0);
    const authOk = new Promise((resolve) => {
      conn.socket.on("data", (chunk) => {
        buf = Buffer.concat([buf, chunk]);
        const parsed = decodeServerFrames(buf);
        buf = parsed.remaining;
        for (const frame of parsed.frames) {
          if (frame.opcode !== 0x1) continue;
          const msg = JSON.parse(frame.text);
          if (msg.type === "auth_ok") resolve(msg);
        }
      });
    });
    conn.socket.write(makeMaskedClientFrame(JSON.stringify({ type: "auth", token, version: "2.2.1" })));
    const okMsg = await authOk;
    assert.equal(okMsg.serverVersion, "2.2.1");
    return conn;
  };

  try {
    const conn1 = await connectAndAuth(`chrome-extension://${chromeId}`);
    const pendingCall = bridge.callExtension("browser_read_page", {}, { timeoutMs: 10_000 });
    const pendingAssertion = assert.rejects(() => pendingCall, /Superseded by newer extension connection/);
    const conn2 = await connectAndAuth(`moz-extension://${ffUuid}`);

    await pendingAssertion;
    conn1.socket.destroy();
    conn2.socket.destroy();
  } finally {
    await bridge.stop();
  }
});

test("Static Audit: Manifest V3 compliance, zero dependencies, valid PNG icons, zero eval/shell", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  assert.equal(pkg.dependencies, undefined, "Server must have zero third-party runtime dependencies");

  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "extension", "manifest.json"), "utf8"));
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.action.default_popup, undefined, "Must not define default_popup when using openPanelOnActionClick");

  const forbiddenPerms = new Set([
    "debugger",
    "cookies",
    "downloads",
    "history",
    "bookmarks",
    "nativeMessaging",
    "management",
    "userScripts",
  ]);
  for (const p of manifest.permissions || []) {
    assert.equal(forbiddenPerms.has(p), false, `Forbidden high-risk permission declared: ${p}`);
  }

  // Verify PNG icons exist and match declared exact pixel dimensions (IHDR width/height)
  for (const size of [16, 48, 128]) {
    const iconRel = manifest.icons[String(size)];
    const iconPath = path.join(ROOT, "extension", iconRel);
    assert.equal(fs.existsSync(iconPath), true, `Missing icon: ${iconPath}`);
    const png = fs.readFileSync(iconPath);
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", "Invalid PNG signature");
    assert.equal(png.readUInt32BE(16), size, `Icon ${iconRel} width mismatch`);
    assert.equal(png.readUInt32BE(20), size, `Icon ${iconRel} height mismatch`);
  }

  // Verify zero eval / new Function / child_process in production code
  const prodFiles = [
    "server/index.mjs",
    "server/ws-bridge.mjs",
    "server/tools-schema.mjs",
    "extension/background/service-worker.js",
    "extension/background/dom-actions.js",
    "extension/sidepanel/sidepanel.js",
  ];
  for (const rel of prodFiles) {
    const src = fs.readFileSync(path.join(ROOT, rel), "utf8");
    assert.equal(/\beval\s*\(/.test(src), false, `Found eval() in ${rel}`);
    assert.equal(/new\s+Function\s*\(/.test(src), false, `Found new Function() in ${rel}`);
    assert.equal(/child_process/.test(src), false, `Found child_process in ${rel}`);
  }

  // Verify sidepanel HTML has zero inline scripts or inline event handlers
  const html = fs.readFileSync(path.join(ROOT, "extension", "sidepanel", "sidepanel.html"), "utf8");
  assert.equal(/<script(?![^>]*\bsrc=)[^>]*>/i.test(html), false, "Found inline <script> in sidepanel.html");
  assert.equal(/\son[a-z]+\s*=/i.test(html), false, "Found inline event handler attribute in sidepanel.html");
  assert.equal(TOOL_DEFINITIONS.length, 22, "Expected 22 structured MCP tools");
  assert.equal(fs.existsSync(path.join(ROOT, "AI_SETUP.md")), true, "Missing AI_SETUP.md");
  assert.equal(fs.existsSync(path.join(ROOT, "skill", "SKILL.md")), true, "Missing skill/SKILL.md");
  assert.equal(fs.existsSync(path.join(ROOT, "docs", "README_EN.md")), true, "Missing English README");
  assert.equal(fs.existsSync(path.join(ROOT, "docs", "assets", "banner.svg")), true, "Missing Hero Banner SVG");
  assert.equal(fs.existsSync(path.join(ROOT, "docs", "assets", "architecture.svg")), true, "Missing Architecture SVG");
  assert.equal(fs.existsSync(path.join(ROOT, "docs", "assets", "sidepanel-preview.svg")), true, "Missing Side Panel Preview SVG");
  assert.equal(fs.existsSync(path.join(ROOT, "docs", "assets", "en", "banner.svg")), true, "Missing EN Hero Banner SVG");
  assert.equal(fs.existsSync(path.join(ROOT, "docs", "assets", "en", "sidepanel-preview.svg")), true, "Missing EN Side Panel Preview SVG");

  // Verify v1.3 tab lifecycle & domain policy invariants exist in service worker and Side Panel
  const swSrc = fs.readFileSync(path.join(ROOT, "extension", "background", "service-worker.js"), "utf8");
  assert.match(swSrc, /autoConnect:\s*true/, "Expected default autoConnect: true in service-worker.js");
  assert.match(swSrc, /maxAiTabs:\s*3/, "Expected default maxAiTabs: 3 in service-worker.js");
  assert.match(swSrc, /idleCloseMinutes:\s*0/, "Expected default idleCloseMinutes: 0 in service-worker.js");
  assert.match(swSrc, /backgroundTabs:\s*false/, "Expected default backgroundTabs: false in service-worker.js");
  assert.match(swSrc, /domainPolicyMode:\s*"denylist"/, "Expected default domainPolicyMode in service-worker.js");
  assert.match(swSrc, /CLOSE_AI_TABS/, "Expected CLOSE_AI_TABS message handler in service-worker.js");
  assert.match(html, /id="select-max-tabs"/, "Expected max AI tabs control in sidepanel.html");
  assert.match(html, /id="select-idle-close"/, "Expected idle auto-close control in sidepanel.html");
  assert.match(html, /id="btn-close-ai-tabs"/, "Expected one-click close AI tabs button in sidepanel.html");
  assert.match(html, /id="chk-bg-tabs"/, "Expected background tabs toggle in sidepanel.html");
  assert.match(html, /id="select-domain-mode"/, "Expected domain policy mode selector in sidepanel.html");

  // Verify v2.2.1 security & compatibility regression invariants
  const domSrc = fs.readFileSync(path.join(ROOT, "extension", "background", "dom-actions.js"), "utf8");
  assert.match(swSrc, /args\.closeTabOnDone\s*!==\s*true/, "Expected closeTabOnDone workflows to be non-read-only");
  assert.match(swSrc, /if\s*\(merged\.accentColor\s*===\s*"lime"\)\s*\{\s*merged\.accentColor\s*=\s*"gx_acid";/, "Expected legacy lime -> gx_acid migration in getSettings()");
  assert.match(swSrc, /assertTabAccessible\(existing,\s*settings\)/, "Expected assertTabAccessible on switch/close tab");
  assert.match(swSrc, /assertTabAccessible\(finalTab,\s*settings\)/, "Expected assertTabAccessible after navigation/reload");
  assert.match(swSrc, /assertTabAccessible\(loadedTab\s*\|\|\s*afterTab,\s*settings\)/, "Expected assertTabAccessible after click-triggered navigation");
  assert.match(swSrc, /isHudTabPermitted/, "Expected domain/payment guard filtering on HUD sync/preview");
  assert.match(swSrc, /PAUSE_WAIT_LIMIT_MS\s*=\s*50_000/, "Expected workflow/batch pause timeout below 60s MCP limit");
  assert.match(swSrc, /executionResult\?\.isPassword\s*!==\s*false/, "Expected unconditional browser_type redaction when DOM isPassword is unknown");
  assert.match(swSrc, /waitIfPausedOrAbort\(`Workflow at step #\$\{i \+ 1\}`,\s*requestDeadline\)/, "Expected shared requestDeadline in workflow pause checks");
  assert.match(swSrc, /waitIfPausedOrAbort\("browser_batch_read",\s*requestDeadline\)/, "Expected shared requestDeadline in batch_read pause checks");
  assert.match(swSrc, /ok:\s*!abortReason/, "Expected browser_batch_read to return ok: false when aborted");
  assert.match(swSrc, /TAB_ALLOWED_MESSAGES\s*=\s*new Set\(\["HUD_PAUSE",\s*"HUD_RESUME",\s*"HUD_ABORT"\]\)/, "Expected explicit tab-sender allowlist in onMessage");
  assert.match(swSrc, /sender\?\.id\s*!==\s*chrome\.runtime\.id/, "Expected sender.id check in onMessage");
  assert.match(swSrc, /if\s*\(sender\.tab\s*&&\s*!TAB_ALLOWED_MESSAGES\.has\(message\?\.type\)\)/, "Expected sender.tab guard for privileged messages");
  assert.match(domSrc, /if\s*\(ev\.isTrusted\s*&&\s*ev\.key\s*===\s*"Escape"/, "Expected ev.isTrusted guard in HUD Escape handler");

  // Round 3 security & reliability regression assertions
  assert.match(swSrc, /function assertTabAccessible\(tab,\s*settings\)\s*\{[\s\S]*?if\s*\(tab\?\.pendingUrl\)\s*\{\s*assertUrlPermitted\(tab\.pendingUrl,\s*settings\);/, "Expected pendingUrl check in assertTabAccessible");
  assert.match(swSrc, /chrome\.tabs\.query\(\{\s*windowId:\s*tab\.windowId,\s*active:\s*true\s*\}\)/, "Expected active tab re-check before captureVisibleTab");
  assert.equal((swSrc.match(/capturedTab\s*=\s*await assertActiveTarget\(\);/g) || []).length, 2, "Expected assertActiveTarget() before both annotated and non-annotated captureVisibleTab calls");
  assert.match(swSrc, /s\.params\?\.url/, "Expected confirm-mode workflowHint to include step URLs");
  assert.match(swSrc, /isHudTabPermitted\(liveTab\.url,\s*settings\)/, "Expected isHudTabPermitted guard on workflow lastMeta refresh");
  assert.equal((swSrc.match(/await waitIfPausedOrAbort\("browser_batch_read",\s*requestDeadline\);/g) || []).length, 2, "Expected both pre-open and post-load waitIfPausedOrAbort checks in browser_batch_read");
  assert.match(swSrc, /async function triggerKillSwitch\(\)\s*\{\s*disconnectBridge\("Kill Switch activated"\);\s*await updateRuntimeState\(\{[\s\S]*?killSwitchActive:\s*true,[\s\S]*?\}\);[\s\S]*?await clearHudOnActiveTabs\(\);/, "Expected disconnectBridge + killSwitchActive persistence before clearHudOnActiveTabs in triggerKillSwitch");

  // Round 4 security & reliability regression assertions
  assert.match(swSrc, /if\s*\(msg\.type\s*===\s*"auth_ok"\)\s*\{\s*if\s*\(socket\s*!==\s*ws\)\s*return;/, "Expected stale-socket guard at top of auth_ok handler");
  assert.match(swSrc, /Number\(somRes\?\.totalRefs\s*\?\?\s*0\)\s*===\s*0/, "Expected browser_screenshot to check totalRefs before re-snapshotting");
  assert.match(domSrc, /return\s*\{\s*ok:\s*true,\s*count,\s*totalRefs\s*\};/, "Expected injectedSetOfMarkShow to return totalRefs");
  assert.match(domSrc, /optionNodes\.length\s*===\s*0\s*&&\s*container\s*!==\s*doc[\s\S]*?querySelectorAll\("li"\)/, "Expected injectedSelect li fallback to be scoped when container !== doc");
  assert.match(domSrc, /wantedLower\.length\s*>\s*0\s*\?\s*meta\.find\(\(m\)\s*=>\s*m\.txt\.includes\(wantedLower\)\)/, "Expected non-empty guard before substring option matching in injectedSelect");
  assert.match(swSrc, /if\s*\(message\?\.type\s*===\s*"CONNECT"\)\s*\{[\s\S]*?candidateToken\.length\s*<\s*16[\s\S]*?candidatePort\s*<\s*1024[\s\S]*?saveSettings\(message\.payload\)[\s\S]*?killSwitchActive:\s*false/, "Expected CONNECT to validate token and port before saving settings or clearing killSwitchActive");

  // Round 5 stale-socket & concurrent connectBridge() regression assertions
  assert.match(swSrc, /let connectEpoch = 0;/, "Expected connectEpoch counter in service-worker.js");
  assert.match(swSrc, /function disconnectBridge\(reason = ""\)\s*\{\s*connectEpoch \+= 1;\s*closeCurrentSocket\(reason\);\s*\}/, "Expected disconnectBridge() to bump connectEpoch before closing socket");
  assert.match(swSrc, /const epoch = \+\+connectEpoch;[\s\S]*?if \(epoch !== connectEpoch[\s\S]*?closeCurrentSocket\("Reconnecting"\);\s*(?:\/\/[^\n]*\n\s*)?const wsUrl =/, "Expected connectBridge() to verify connectEpoch and close any active socket before opening WebSocket");
  assert.match(swSrc, /ws\.addEventListener\("open",\s*\(\) => \{\s*if \(socket !== ws\)/, "Expected stale-socket guard in WebSocket open handler");
  assert.match(swSrc, /if \(msg\.type === "auth_error"\)\s*\{\s*if \(socket !== ws\) return;[\s\S]*?await updateRuntimeState\([\s\S]*?\);\s*if \(socket !== ws\) return;\s*disconnectBridge\("Auth failed"\);/, "Expected stale-socket guards before and after await in auth_error handler");
  assert.match(swSrc, /if \(msg\.type === "request" && msg\.id != null\)\s*\{\s*if \(socket !== ws\) return;/, "Expected stale-socket guard before executeTool() in request handler");
});
