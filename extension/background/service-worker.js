/**
 * Antigravity-Chrome (Antigravity Net.Coffee Extension) — Manifest V3 Service Worker
 *
 * Security & MV3 reliability guarantees:
 * - Zero global-only persistent state (settings/logs in chrome.storage.local,
 *   ephemeral runtime/approval status synced to chrome.storage.session).
 * - Connects ONLY to ws://127.0.0.1:<port>/bridge using first-frame Pairing Token auth.
 * - Hard-blocks privileged schemes (chrome://, chrome-extension://, file://, javascript:, data:).
 * - Enforces Permission Mode (full / confirm / readonly), Domain Denylist (including tab switch/close),
 *   and instant Kill Switch.
 * - Redacts password values in local audit logs — both heuristically AND whenever DOM confirms
 *   target input type === "password" (even when targeted only by ref).
 * - Reconciles live WebSocket state across MV3 worker restarts + chrome.runtime.onStartup auto-reconnect.
 */
import {
  injectedCheckWaitCondition,
  injectedClearHud,
  injectedClick,
  injectedFillForm,
  injectedHover,
  injectedPressKey,
  injectedReadPage,
  injectedScroll,
  injectedSelect,
  injectedSetOfMarkHide,
  injectedSetOfMarkShow,
  injectedShowHud,
  injectedSnapshot,
  injectedType,
} from "./dom-actions.js";

const DEFAULT_SETTINGS = {
  port: 18765,
  token: "",
  autoConnect: true,
  permissionMode: "full", // "full" | "confirm" | "readonly"
  showHud: true,
  hudStyle: "notch", // "notch" (A) | "instrument" (C) | "corner" (D)
  cursorStyle: "classic", // "classic" | "halo" | "ghost" | "reticle"
  accentColor: "violet", // "violet" | "blue" | "teal" | "green" | "orange" | "red" | "pink" | "graphite" | "gx_crimson" | "gx_vapor" | "gx_subzero" | "gx_acid"
  autoTabGroup: true,
  maxAiTabs: 3, // 0 = unlimited, 1 | 2 | 3 | 5
  idleCloseMinutes: 0, // 0 = off, 5 | 15 | 30
  backgroundTabs: false, // true = open AI tabs in background without stealing focus
  domainPolicyMode: "denylist", // "denylist" | "allowlist"
  protectPaymentPages: true,
  auditRetentionHours: 168, // 0 = manual, 1, 8, 24, 168 (7d), 720 (30d)
  dismissedQuickstart: false,
  denylist: [],
  uiLang: "ru", // "auto" | "ru" | "en" | "zh"
};

const ALLOWED_AUDIT_RETENTION_HOURS = new Set([0, 1, 8, 24, 168, 720]);
const ALLOWED_MAX_AI_TABS = new Set([0, 1, 2, 3, 5]);
const ALLOWED_IDLE_CLOSE_MINUTES = new Set([0, 5, 15, 30]);

const READ_ONLY_TOOLS = new Set([
  "browser_status",
  "browser_list_tabs",
  "browser_snapshot",
  "browser_read_page",
  "browser_batch_read",
  "browser_hover",
  "browser_scroll",
  "browser_wait_for",
  "browser_screenshot",
]);

const BUILTIN_PAYMENT_HOSTS = [
  "alipay.com",
  "pay.weixin.qq.com",
  "wx.tenpay.com",
  "checkout.stripe.com",
  "paypal.com",
  "icbc.com.cn",
  "cmbchina.com",
  "ccb.com",
  "abchina.com",
  "boc.cn",
  "bankcomm.com",
];

const BUILTIN_PAYMENT_PATHS = ["/checkout", "/cashier", "/pay/", "/payment", "/billing/pay"];

const RECONNECT_ALARM = "chrome-mcp-pilot-watchdog";
const AUDIT_PRUNE_ALARM = "antigravity-chrome-audit-prune";
const IDLE_TAB_CLEANUP_ALARM = "antigravity-chrome-idle-tabs";
const MAX_AUDIT_ENTRIES = 200;

let socket = null;
let heartbeatTimer = null;
let connectEpoch = 0;
const pendingApprovals = new Map();

// Synchronous top-level MV3 setup (Chromium Side Panel or Firefox Sidebar)
chrome.sidePanel?.setPanelBehavior?.({ openPanelOnActionClick: true })?.catch?.(() => {});
if (!chrome.sidePanel && chrome.action?.onClicked) {
  chrome.action.onClicked.addListener(() => {
    try {
      globalThis.browser?.sidebarAction?.toggle?.();
    } catch {}
  });
}

function getBridgeOriginExtensionId() {
  try {
    const host = new URL(chrome.runtime.getURL("")).hostname;
    if (host) return host.toLowerCase();
  } catch {}
  return chrome.runtime.id;
}

function sanitizeSettingsPatch(raw = {}) {
  const clean = {};
  if (raw.port !== undefined) {
    const p = Number(raw.port);
    if (Number.isInteger(p) && p >= 1024 && p <= 65535) clean.port = p;
  }
  if (typeof raw.token === "string") {
    clean.token = raw.token.trim().slice(0, 256);
  }
  if (raw.autoConnect !== undefined) {
    clean.autoConnect = Boolean(raw.autoConnect);
  }
  if (["full", "confirm", "readonly"].includes(raw.permissionMode)) {
    clean.permissionMode = raw.permissionMode;
  }
  if (raw.showHud !== undefined) {
    clean.showHud = Boolean(raw.showHud);
  }
  if (["notch", "instrument", "corner"].includes(raw.hudStyle)) {
    clean.hudStyle = raw.hudStyle;
  }
  if (["classic", "halo", "ghost", "reticle"].includes(raw.cursorStyle)) {
    clean.cursorStyle = raw.cursorStyle;
  }
  if (raw.accentColor === "lime") {
    clean.accentColor = "gx_acid";
  } else if (
    [
      "violet",
      "blue",
      "teal",
      "green",
      "orange",
      "red",
      "pink",
      "graphite",
      "gx_crimson",
      "gx_vapor",
      "gx_subzero",
      "gx_acid",
    ].includes(raw.accentColor)
  ) {
    clean.accentColor = raw.accentColor;
  }
  if (raw.autoTabGroup !== undefined) {
    clean.autoTabGroup = Boolean(raw.autoTabGroup);
  }
  if (raw.maxAiTabs !== undefined) {
    const cap = Number(raw.maxAiTabs);
    if (ALLOWED_MAX_AI_TABS.has(cap)) {
      clean.maxAiTabs = cap;
    }
  }
  if (raw.idleCloseMinutes !== undefined) {
    const mins = Number(raw.idleCloseMinutes);
    if (ALLOWED_IDLE_CLOSE_MINUTES.has(mins)) {
      clean.idleCloseMinutes = mins;
    }
  }
  if (raw.backgroundTabs !== undefined) {
    clean.backgroundTabs = Boolean(raw.backgroundTabs);
  }
  if (["denylist", "allowlist"].includes(raw.domainPolicyMode)) {
    clean.domainPolicyMode = raw.domainPolicyMode;
  }
  if (raw.protectPaymentPages !== undefined) {
    clean.protectPaymentPages = Boolean(raw.protectPaymentPages);
  }
  if (raw.auditRetentionHours !== undefined) {
    const hrs = Number(raw.auditRetentionHours);
    if (ALLOWED_AUDIT_RETENTION_HOURS.has(hrs)) {
      clean.auditRetentionHours = hrs;
    }
  }
  if (raw.dismissedQuickstart !== undefined) {
    clean.dismissedQuickstart = Boolean(raw.dismissedQuickstart);
  }
  if (Array.isArray(raw.denylist)) {
    clean.denylist = Array.from(
      new Set(
        raw.denylist
          .map((item) => String(item || "").trim().toLowerCase().slice(0, 128))
          .filter(Boolean)
      )
    ).slice(0, 200);
  }
  if (["auto", "ru", "zh", "en"].includes(raw.uiLang)) {
    clean.uiLang = raw.uiLang;
  }
  return clean;
}

async function getSettings() {
  const { settings } = await chrome.storage.local.get({ settings: DEFAULT_SETTINGS });
  const merged = { ...DEFAULT_SETTINGS, ...(settings || {}) };
  if (merged.accentColor === "lime") {
    merged.accentColor = "gx_acid";
  }
  return merged;
}

async function saveSettings(partial) {
  const current = await getSettings();
  const next = { ...current, ...sanitizeSettingsPatch(partial) };
  await chrome.storage.local.set({ settings: next });
  await broadcastState();
  return next;
}

async function getRuntimeState() {
  const { runtimeState } = await chrome.storage.session.get({
    runtimeState: {
      connected: false,
      connecting: false,
      paused: false,
      killSwitchActive: false,
      manuallyDisconnected: false,
      lastError: "",
      connectedAt: null,
      pendingApproval: null,
    },
  });
  const liveConnected = Boolean(socket && socket.readyState === WebSocket.OPEN);
  const liveConnecting = Boolean(socket && socket.readyState === WebSocket.CONNECTING);
  if (runtimeState.connected !== liveConnected || runtimeState.connecting !== liveConnecting) {
    const reconciled = {
      ...runtimeState,
      connected: liveConnected,
      connecting: liveConnecting,
      ...(liveConnected ? {} : { connectedAt: null }),
    };
    await chrome.storage.session.set({ runtimeState: reconciled });
    await updateActionBadge(reconciled);
    return reconciled;
  }
  return runtimeState;
}

async function updateRuntimeState(partial) {
  const prev = await getRuntimeState();
  const next = { ...prev, ...partial };
  await chrome.storage.session.set({ runtimeState: next });
  await updateActionBadge(next);
  await broadcastState();
  return next;
}

const DEFAULT_ACTION_ICONS = {
  16: "icons/icon-16.png",
  48: "icons/icon-48.png",
  128: "icons/icon-128.png",
};

const ONLINE_ACTION_ICONS = {
  16: "icons/icon-16-on.png",
  48: "icons/icon-48-on.png",
  128: "icons/icon-128-on.png",
};

async function updateActionBadge(state) {
  try {
    if (state.killSwitchActive) {
      await chrome.action.setIcon({ path: DEFAULT_ACTION_ICONS });
      await chrome.action.setBadgeText({ text: "×" });
      await chrome.action.setBadgeBackgroundColor({ color: "#e11d48" });
      await chrome.action.setBadgeTextColor?.({ color: "#ffffff" });
      await chrome.action.setTitle({ title: "ClickGravity · Экстренный стоп (нажми, чтобы снять)" });
    } else if (state.paused && state.connected) {
      await chrome.action.setIcon({ path: ONLINE_ACTION_ICONS });
      await chrome.action.setBadgeText({ text: "||" });
      await chrome.action.setBadgeBackgroundColor({ color: "#d97706" });
      await chrome.action.setBadgeTextColor?.({ color: "#ffffff" });
      await chrome.action.setTitle({ title: "ClickGravity · Пауза (управление у тебя)" });
    } else if (state.connected) {
      await chrome.action.setIcon({ path: ONLINE_ACTION_ICONS });
      await chrome.action.setBadgeText({ text: "" });
      await chrome.action.setTitle({ title: "ClickGravity · Подключено к локальному MCP" });
    } else if (state.connecting) {
      await chrome.action.setIcon({ path: DEFAULT_ACTION_ICONS });
      await chrome.action.setBadgeText({ text: "·" });
      await chrome.action.setBadgeBackgroundColor({ color: "#4f46d9" });
      await chrome.action.setBadgeTextColor?.({ color: "#ffffff" });
      await chrome.action.setTitle({ title: "ClickGravity · Подключение к MCP…" });
    } else {
      await chrome.action.setIcon({ path: DEFAULT_ACTION_ICONS });
      await chrome.action.setBadgeText({ text: "" });
      await chrome.action.setTitle({ title: "ClickGravity · Мост браузера для Antigravity" });
    }
  } catch {}
}

function pruneAuditLogs(logs = [], retentionHours = 168, nowMs = Date.now()) {
  if (!Array.isArray(logs)) return [];
  if (!retentionHours || retentionHours <= 0) return logs;
  const cutoff = nowMs - retentionHours * 3_600_000;
  return logs.filter((entry) => {
    const ts = Date.parse(entry?.time || "");
    return Number.isFinite(ts) && ts >= cutoff;
  });
}

async function pruneStoredAuditLogs(retentionHoursOverride = null) {
  const settings = retentionHoursOverride === null ? await getSettings() : null;
  const retentionHours =
    retentionHoursOverride !== null ? retentionHoursOverride : settings.auditRetentionHours;
  const { auditLogs = [] } = await chrome.storage.local.get({ auditLogs: [] });
  const pruned = pruneAuditLogs(auditLogs, retentionHours);
  if (pruned.length !== auditLogs.length) {
    await chrome.storage.local.set({ auditLogs: pruned });
  }
  return pruned;
}

async function appendAuditLog(entry) {
  const [settings, { auditLogs = [] }] = await Promise.all([
    getSettings(),
    chrome.storage.local.get({ auditLogs: [] }),
  ]);
  const next = pruneAuditLogs(
    [
      {
        id: crypto.randomUUID(),
        time: new Date().toISOString(),
        ...entry,
      },
      ...auditLogs,
    ],
    settings.auditRetentionHours
  ).slice(0, MAX_AUDIT_ENTRIES);
  await chrome.storage.local.set({ auditLogs: next });
  await broadcastState();
}

function publicSettingsView(settings) {
  const { token, ...rest } = settings;
  return {
    ...rest,
    hasToken: Boolean(token && token.length >= 16),
  };
}

async function syncIdleCleanupAlarm(idleCloseMinutes) {
  try {
    if (idleCloseMinutes && idleCloseMinutes > 0) {
      await chrome.alarms.create(IDLE_TAB_CLEANUP_ALARM, { periodInMinutes: 1 });
    } else {
      await chrome.alarms.clear(IDLE_TAB_CLEANUP_ALARM);
    }
  } catch {}
}

async function getManagedAiTabIds() {
  const { managedAiTabs = [] } = await chrome.storage.session.get({ managedAiTabs: [] });
  return Array.isArray(managedAiTabs) ? managedAiTabs.filter((id) => Number.isInteger(id) && id > 0) : [];
}

async function saveManagedAiTabIds(ids) {
  const unique = Array.from(new Set(ids.filter((id) => Number.isInteger(id) && id > 0)));
  await chrome.storage.session.set({ managedAiTabs: unique });
  return unique;
}

async function touchToolActivity() {
  await chrome.storage.session.set({ lastToolActivityAt: Date.now() }).catch(() => {});
}

async function reconcileManagedTabs() {
  const [savedIds, allTabs] = await Promise.all([
    getManagedAiTabIds(),
    chrome.tabs.query({}).catch(() => []),
  ]);
  const liveById = new Map(allTabs.map((t) => [t.id, t]));
  const liveManagedIds = savedIds.filter((id) => {
    const tab = liveById.get(id);
    return Boolean(tab && !tab.pinned);
  });
  if (liveManagedIds.length !== savedIds.length) {
    await saveManagedAiTabIds(liveManagedIds);
  }
  return { managedIds: liveManagedIds, allTabs, liveById };
}

async function getAntigravityGroupTabIds(allTabs = null) {
  if (!chrome.tabGroups?.query) return [];
  try {
    const groups = await chrome.tabGroups.query({ title: ANTIGRAVITY_GROUP_TITLE });
    if (!groups.length) return [];
    const groupIds = new Set(groups.map((g) => g.id));
    const tabs = allTabs || (await chrome.tabs.query({}));
    return tabs.filter((t) => t.id && !t.pinned && groupIds.has(t.groupId)).map((t) => t.id);
  } catch {
    return [];
  }
}

async function getAiTabStats() {
  const { managedIds, allTabs } = await reconcileManagedTabs();
  const groupIds = await getAntigravityGroupTabIds(allTabs);
  const closeable = new Set([...managedIds, ...groupIds]);
  return {
    managedCount: managedIds.length,
    groupCount: groupIds.length,
    closeableCount: closeable.size,
  };
}

async function safeRemoveTabs(tabIds) {
  const uniqueIds = Array.from(new Set(tabIds.filter((id) => Number.isInteger(id) && id > 0)));
  if (uniqueIds.length === 0) return [];
  const allTabs = await chrome.tabs.query({}).catch(() => []);
  const liveById = new Map(allTabs.map((t) => [t.id, t]));
  const toClose = uniqueIds.filter((id) => liveById.has(id));
  if (toClose.length === 0) return [];

  // Prevent accidentally closing an entire Chrome window if all its tabs are in toClose
  const byWindowTotal = new Map();
  const byWindowClose = new Map();
  for (const t of allTabs) {
    byWindowTotal.set(t.windowId, (byWindowTotal.get(t.windowId) || 0) + 1);
  }
  for (const id of toClose) {
    const wId = liveById.get(id).windowId;
    byWindowClose.set(wId, (byWindowClose.get(wId) || 0) + 1);
  }
  for (const [wId, closeCount] of byWindowClose.entries()) {
    if (closeCount >= (byWindowTotal.get(wId) || 0)) {
      await chrome.tabs.create({ windowId: wId, active: false }).catch(() => {});
    }
  }

  await chrome.tabs.remove(toClose).catch(async () => {
    for (const id of toClose) {
      await chrome.tabs.remove(id).catch(() => {});
    }
  });

  const closedSet = new Set(toClose);
  const prevManaged = await getManagedAiTabIds();
  await saveManagedAiTabIds(prevManaged.filter((id) => !closedSet.has(id)));
  return toClose;
}

async function enforceAiTabCapBeforeOpen(settings) {
  const cap = Number(settings?.maxAiTabs) || 0;
  if (cap <= 0) return [];
  const { managedIds, liveById } = await reconcileManagedTabs();
  if (managedIds.length < cap) return [];

  const needToClose = managedIds.length - cap + 1;
  // Prefer evicting oldest inactive AI-opened tabs first, then oldest active AI-opened tabs
  const ordered = [
    ...managedIds.filter((id) => !liveById.get(id)?.active),
    ...managedIds.filter((id) => liveById.get(id)?.active),
  ];
  const victims = ordered.slice(0, needToClose);
  return await safeRemoveTabs(victims);
}

async function closeAllAiTabs({ includeGroupTabs = true, reason = "manual" } = {}) {
  const { managedIds, allTabs } = await reconcileManagedTabs();
  const groupIds = includeGroupTabs ? await getAntigravityGroupTabIds(allTabs) : [];
  const targets = Array.from(new Set([...managedIds, ...groupIds]));
  if (targets.length === 0) {
    await broadcastState();
    return { ok: true, closedCount: 0, closedTabIds: [] };
  }
  const closedTabIds = await safeRemoveTabs(targets);
  await appendAuditLog({
    tool: reason === "idle" ? "IDLE_AUTO_CLOSE_TABS" : "CLOSE_AI_TABS",
    ok: true,
    args: { closedCount: closedTabIds.length, reason },
  });
  return { ok: true, closedCount: closedTabIds.length, closedTabIds };
}

async function broadcastState() {
  try {
    const [settings, runtimeState, { auditLogs = [] }, aiTabStats] = await Promise.all([
      getSettings(),
      getRuntimeState(),
      chrome.storage.local.get({ auditLogs: [] }),
      getAiTabStats(),
    ]);
    await chrome.runtime.sendMessage({
      type: "STATE_UPDATE",
      settings: publicSettingsView(settings),
      runtimeState: { ...runtimeState, aiTabCount: aiTabStats.closeableCount, managedAiTabCount: aiTabStats.managedCount },
      auditLogs: auditLogs.slice(0, 60),
      extensionId: getBridgeOriginExtensionId(),
    });
  } catch {
    // Side panel may not be open — safe to ignore
  }
}

function isAllowedHttpUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function matchesDomainRule(rawUrl, rules = []) {
  if (!Array.isArray(rules) || rules.length === 0) return "";
  let host = "";
  try {
    host = new URL(rawUrl).hostname.toLowerCase();
  } catch {
    return "";
  }
  for (const rawPattern of rules) {
    const pattern = String(rawPattern || "").trim().toLowerCase();
    if (!pattern) continue;
    const clean = pattern.replace(/^\*\./, "");
    if (host === clean || host.endsWith(`.${clean}`)) {
      return pattern;
    }
  }
  return "";
}

function getDomainPolicyBlockReason(rawUrl, settings) {
  const mode = settings?.domainPolicyMode === "allowlist" ? "allowlist" : "denylist";
  const rules = Array.isArray(settings?.denylist) ? settings.denylist : [];
  if (mode === "allowlist") {
    if (rules.length === 0) {
      return "Allowlist mode is active with no allowed domains configured in Antigravity-Chrome Side Panel.";
    }
    if (!matchesDomainRule(rawUrl, rules)) {
      return `Blocked by user domain allowlist (${rawUrl}).`;
    }
    return "";
  }
  const denied = matchesDomainRule(rawUrl, rules);
  if (denied) {
    return `Blocked by user domain denylist rule "${denied}" (${rawUrl}).`;
  }
  return "";
}

function matchesPaymentGuard(rawUrl, settings) {
  if (settings?.protectPaymentPages === false) return "";
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return "";
  }
  const host = parsed.hostname.toLowerCase();
  const pathname = parsed.pathname.toLowerCase();
  for (const domain of BUILTIN_PAYMENT_HOSTS) {
    if (host === domain || host.endsWith(`.${domain}`)) {
      return `payment host "${domain}"`;
    }
  }
  for (const prefix of BUILTIN_PAYMENT_PATHS) {
    if (pathname === prefix || pathname.startsWith(prefix)) {
      return `checkout route "${prefix}"`;
    }
  }
  return "";
}

function assertUrlPermitted(rawUrl, settings) {
  if (!isAllowedHttpUrl(rawUrl)) {
    throw new Error(
      `Blocked privileged or non-HTTP(S) URL (${rawUrl || "unknown"}). Antigravity-Chrome only accesses http:// and https:// pages.`
    );
  }
  const domainErr = getDomainPolicyBlockReason(rawUrl, settings);
  if (domainErr) {
    throw new Error(domainErr);
  }
  const paymentHit = matchesPaymentGuard(rawUrl, settings);
  if (paymentHit) {
    throw new Error(
      `Blocked by built-in Payment & Checkout Guard (${paymentHit}). Disable this guard in Antigravity-Chrome Side Panel only if you intentionally want AI on payment pages.`
    );
  }
}

function redactArgsForAudit(tool, args, executionResult = null) {
  if (!args || typeof args !== "object") return {};
  const clone = { ...args };
  if (tool === "browser_type") {
    const sel = String(clone.selector || "").toLowerCase();
    const isSensitiveByName =
      sel.includes("pass") || sel.includes("pwd") || sel.includes("secret") || sel.includes("token");
    if (executionResult?.isPassword || isSensitiveByName) {
      clone.text = "•••••• (password)";
    } else if (executionResult?.isPassword !== false) {
      clone.text = "•••••• (redacted)";
    } else if (typeof clone.text === "string" && clone.text.length > 48) {
      clone.text = `${clone.text.slice(0, 48)}… (${clone.text.length} chars)`;
    }
  }
  if (tool === "browser_fill_form" && Array.isArray(clone.fields)) {
    clone.fields = clone.fields.map((f) => ({
      ref: f.ref,
      selector: f.selector,
      value: typeof f.value === "boolean" ? f.value : "•••••• (form field)",
    }));
  }
  if (tool === "browser_run_workflow" && Array.isArray(clone.steps)) {
    clone.steps = clone.steps.map((s) => ({
      action: s.action,
      params: redactArgsForAudit(`browser_${s.action}`, s.params || {}),
    }));
  }
  return clone;
}

async function resolveTargetTab(tabId) {
  if (Number.isInteger(tabId) && tabId > 0) {
    const tab = await chrome.tabs.get(tabId);
    if (!tab) throw new Error(`Tab ${tabId} not found.`);
    return tab;
  }
  const win = await chrome.windows.getLastFocused({ populate: true });
  const activeTab = win?.tabs?.find((t) => t.active);
  if (activeTab) return activeTab;

  const [fallback] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!fallback) throw new Error("No active Chrome tab found.");
  return fallback;
}

function assertTabAccessible(tab, settings) {
  assertUrlPermitted(tab?.url || "", settings);
  if (tab?.pendingUrl) {
    assertUrlPermitted(tab.pendingUrl, settings);
  }
}

async function waitForTabComplete(tabId, timeoutMs = 20_000) {
  const current = await chrome.tabs.get(tabId).catch(() => null);
  if (current?.status === "complete") return current;

  return await new Promise((resolve) => {
    let settled = false;
    const finish = async () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      chrome.tabs.onUpdated.removeListener(onUpdated);
      const latest = await chrome.tabs.get(tabId).catch(() => current);
      resolve(latest);
    };
    const onUpdated = (updatedId, changeInfo) => {
      if (updatedId === tabId && changeInfo.status === "complete") {
        void finish();
      }
    };
    const timer = setTimeout(() => void finish(), timeoutMs);
    chrome.tabs.onUpdated.addListener(onUpdated);
  });
}

async function requestHumanApproval({ tool, summary, tabUrl }) {
  const approvalId = crypto.randomUUID();
  const payload = {
    id: approvalId,
    tool,
    summary,
    tabUrl: tabUrl || "",
    requestedAt: new Date().toISOString(),
  };

  await updateRuntimeState({ pendingApproval: payload });

  return await new Promise((resolve, reject) => {
    const timer = setTimeout(async () => {
      pendingApprovals.delete(approvalId);
      const cur = await getRuntimeState();
      if (cur.pendingApproval?.id === approvalId) {
        await updateRuntimeState({ pendingApproval: null });
      }
      reject(new Error("User approval timed out (60s) in Antigravity-Chrome Side Panel."));
    }, 60_000);

    pendingApprovals.set(approvalId, {
      resolve: async (approved) => {
        clearTimeout(timer);
        pendingApprovals.delete(approvalId);
        await updateRuntimeState({ pendingApproval: null });
        if (approved) resolve(true);
        else reject(new Error("Action denied by user in Antigravity-Chrome Side Panel."));
      },
    });
  });
}

async function runInTab(tabId, func, args = []) {
  let results;
  try {
    results = await chrome.scripting.executeScript({
      target: { tabId },
      func,
      args,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/Missing host permission|Host permission|No host permission/i.test(msg)) {
      throw new Error(
        "Missing site permission in your browser. Click 'Grant site access' in the ClickGravity sidebar (Firefox) or enable website access in extension settings."
      );
    }
    throw err;
  }
  const first = results?.[0];
  if (!first) {
    throw new Error("Script execution returned no result.");
  }
  return first.result;
}

const ANTIGRAVITY_GROUP_TITLE = "Antigravity";

function resolveUiLang(settings) {
  if (settings?.uiLang === "ru" || settings?.uiLang === "zh" || settings?.uiLang === "en") {
    return settings.uiLang;
  }
  try {
    const uiLocale = (chrome.i18n?.getUILanguage?.() || "").toLowerCase();
    if (uiLocale.startsWith("ru")) return "ru";
    if (uiLocale.startsWith("zh")) return "zh";
    return "en";
  } catch {
    return "ru";
  }
}

async function ensureAntigravityTabGroup(tabId, settings) {
  if (!settings?.autoTabGroup || !Number.isInteger(tabId) || tabId <= 0) return null;
  if (!chrome.tabs?.group) return null;
  try {
    const tab = await chrome.tabs.get(tabId);
    if (!tab || tab.pinned) return null; // Chrome cannot group pinned tabs

    let targetGroupId = null;
    if (chrome.tabGroups?.query) {
      const groups = await chrome.tabGroups.query({
        windowId: tab.windowId,
        title: ANTIGRAVITY_GROUP_TITLE,
      });
      if (groups.length > 0) {
        targetGroupId = groups[0].id;
      }
    }

    if (targetGroupId != null) {
      if (tab.groupId !== targetGroupId) {
        await chrome.tabs.group({ groupId: targetGroupId, tabIds: [tabId] });
      }
      if (chrome.tabGroups?.update) {
        await chrome.tabGroups.update(targetGroupId, {
          title: ANTIGRAVITY_GROUP_TITLE,
          color: "purple",
          collapsed: false,
        });
      }
      return targetGroupId;
    }

    const newGroupId = await chrome.tabs.group({
      tabIds: [tabId],
      createProperties: { windowId: tab.windowId },
    });
    if (chrome.tabGroups?.update) {
      await chrome.tabGroups.update(newGroupId, {
        title: ANTIGRAVITY_GROUP_TITLE,
        color: "purple",
        collapsed: false,
      });
    }
    return newGroupId;
  } catch {
    return null;
  }
}

async function maybeShowHud(tabId, settings, zhText, enText, ruText, extra = {}) {
  if (!settings.showHud) return;
  const lang = resolveUiLang(settings);
  const action =
    lang === "ru" ? ruText || enText || zhText : lang === "en" ? enText || zhText : zhText || enText;
  try {
    await runInTab(tabId, injectedShowHud, [
      {
        action,
        lang,
        hudStyle: settings.hudStyle || "notch",
        cursorStyle: settings.cursorStyle || "classic",
        accentColor: settings.accentColor || "violet",
        paused: Boolean(extra.paused),
        progress: extra.progress || null,
      },
    ]);
  } catch {}
}

function isHudTabPermitted(rawUrl, settings) {
  return (
    isAllowedHttpUrl(rawUrl) &&
    !getDomainPolicyBlockReason(rawUrl, settings) &&
    !matchesPaymentGuard(rawUrl, settings)
  );
}

async function syncHudPauseStateOnActiveTabs(paused) {
  const settings = await getSettings();
  if (!settings.showHud) return;
  const lang = resolveUiLang(settings);
  try {
    const tabs = await chrome.tabs.query({ active: true });
    await Promise.all(
      tabs
        .filter((t) => t.id && isHudTabPermitted(t.url, settings) && (!t.pendingUrl || isHudTabPermitted(t.pendingUrl, settings)))
        .map((t) =>
          runInTab(t.id, injectedShowHud, [
            {
              action: paused ? "" : lang === "ru" ? "Управление возвращено AI" : lang === "en" ? "AI resumed" : "已恢复 AI",
              lang,
              hudStyle: settings.hudStyle || "notch",
              cursorStyle: settings.cursorStyle || "classic",
              accentColor: settings.accentColor || "violet",
              paused: Boolean(paused),
            },
          ]).catch(() => {})
        )
    );
  } catch {}
}

async function previewHudOnActiveTabs(settings) {
  if (!settings?.showHud) return;
  const lang = resolveUiLang(settings);
  const label =
    lang === "ru" ? "Стиль обновлён" : lang === "en" ? "Style updated" : "样式已更新";
  try {
    const tabs = await chrome.tabs.query({ active: true });
    await Promise.all(
      tabs
        .filter((t) => t.id && isHudTabPermitted(t.url, settings) && (!t.pendingUrl || isHudTabPermitted(t.pendingUrl, settings)))
        .map((t) =>
          runInTab(t.id, injectedShowHud, [
            {
              action: label,
              lang,
              hudStyle: settings.hudStyle || "notch",
              cursorStyle: settings.cursorStyle || "classic",
              accentColor: settings.accentColor || "violet",
              paused: false,
            },
          ]).catch(() => {})
        )
    );
  } catch {}
}

async function clearHudOnActiveTabs() {
  try {
    const tabs = await chrome.tabs.query({ active: true });
    await Promise.all(
      tabs
        .filter((t) => t.id && isAllowedHttpUrl(t.url))
        .map((t) => runInTab(t.id, injectedClearHud, []).catch(() => {}))
    );
  } catch {}
}

const PAUSE_WAIT_LIMIT_MS = 50_000;

async function waitIfPausedOrAbort(label, requestDeadline = Date.now() + PAUSE_WAIT_LIMIT_MS) {
  let liveState = await getRuntimeState();
  const checkAbort = (s) => {
    if (s.killSwitchActive) {
      throw new Error(`${label} aborted because Kill Switch / Esc stop was triggered.`);
    }
    if (s.manuallyDisconnected || !socket || socket.readyState !== WebSocket.OPEN) {
      throw new Error(`${label} aborted because the local MCP bridge disconnected.`);
    }
  };
  checkAbort(liveState);
  if (!liveState.paused) return;
  while (liveState.paused && Date.now() < requestDeadline) {
    await new Promise((r) => setTimeout(r, 300));
    liveState = await getRuntimeState();
    checkAbort(liveState);
  }
  if (liveState.paused) {
    throw new Error(
      `${label} stayed paused past the ${PAUSE_WAIT_LIMIT_MS / 1000}s window and timed out. Resume AI control and re-run the command.`
    );
  }
}

async function executeTool(tool, args = {}, { skipApproval = false, workflowProgress = null } = {}) {
  const [settings, state] = await Promise.all([getSettings(), getRuntimeState()]);

  if (state.killSwitchActive && tool !== "browser_status") {
    throw new Error("Kill Switch is active. Disable Kill Switch in ClickGravity Side Panel to resume.");
  }

  if (state.paused && tool !== "browser_status" && tool !== "browser_list_tabs") {
    throw new Error(
      "AI control is paused by the user (ClickGravity). Click Resume in the page banner or Side Panel to continue."
    );
  }

  const isReadOnly =
    tool === "browser_run_workflow"
      ? args.closeTabOnDone !== true &&
        Array.isArray(args.steps) &&
        args.steps.every((s) => READ_ONLY_TOOLS.has(`browser_${s.action}`))
      : READ_ONLY_TOOLS.has(tool);
  if (settings.permissionMode === "readonly" && !isReadOnly) {
    throw new Error(`Tool "${tool}" is blocked because Antigravity-Chrome is in Read-Only mode.`);
  }

  if (tool === "browser_status") {
    const [tab, aiTabStats] = await Promise.all([
      resolveTargetTab(null).catch(() => null),
      getAiTabStats(),
    ]);
    return {
      ok: true,
      extensionName: chrome.runtime.getManifest().name,
      extensionVersion: chrome.runtime.getManifest().version,
      permissionMode: settings.permissionMode,
      domainPolicyMode: settings.domainPolicyMode === "allowlist" ? "allowlist" : "denylist",
      protectPaymentPages: settings.protectPaymentPages !== false,
      autoTabGroup: settings.autoTabGroup !== false,
      backgroundTabs: Boolean(settings.backgroundTabs),
      maxAiTabs: Number(settings.maxAiTabs ?? 3),
      idleCloseMinutes: Number(settings.idleCloseMinutes ?? 0),
      managedAiTabCount: aiTabStats.managedCount,
      aiTabCount: aiTabStats.closeableCount,
      paused: Boolean(state.paused),
      hudStyle: settings.hudStyle || "notch",
      cursorStyle: settings.cursorStyle || "classic",
      accentColor: settings.accentColor || "violet",
      killSwitchActive: state.killSwitchActive,
      denylistCount: settings.denylist.length,
      activeTab: tab ? { tabId: tab.id, title: tab.title, url: tab.url } : null,
    };
  }

  await touchToolActivity();

  if (tool === "browser_list_tabs") {
    const queryOpts = args.currentWindowOnly ? { currentWindow: true } : {};
    const tabs = await chrome.tabs.query(queryOpts);
    return {
      ok: true,
      count: tabs.length,
      tabs: tabs.map((t) => ({
        tabId: t.id,
        windowId: t.windowId,
        index: t.index,
        active: Boolean(t.active),
        pinned: Boolean(t.pinned),
        status: t.status || "",
        title: t.title || "",
        url: t.url || "",
        blocked:
          !isAllowedHttpUrl(t.url) ||
          Boolean(getDomainPolicyBlockReason(t.url, settings)) ||
          Boolean(matchesPaymentGuard(t.url, settings)),
      })),
    };
  }

  // Enforce human approval in "confirm" mode for all state-changing actions
  if (!skipApproval && settings.permissionMode === "confirm" && !isReadOnly) {
    const previewTab = args.tabId
      ? await chrome.tabs.get(args.tabId).catch(() => null)
      : await resolveTargetTab(null).catch(() => null);
    const previewTabId = args.tabId || previewTab?.id || null;
    const workflowHint =
      tool === "browser_run_workflow" && Array.isArray(args.steps)
        ? `workflow(${args.steps
            .map((s) => {
              const details = [];
              if (s.params?.url) details.push(s.params.url);
              if (s.params?.tabId && s.params.tabId !== previewTabId) details.push(`tab:${s.params.tabId}`);
              return details.length > 0 ? `${s.action}[${details.join(", ")}]` : s.action;
            })
            .join(" -> ")})`
        : `${tool} ${JSON.stringify(redactArgsForAudit(tool, args)).slice(0, 140)}`;
    await requestHumanApproval({
      tool,
      summary: workflowHint,
      tabUrl: args.url || previewTab?.url || "",
    });
  }

  if (tool === "browser_run_workflow") {
    const steps = Array.isArray(args.steps) ? args.steps : [];
    const stopOnError = args.stopOnError !== false;
    const compactOutput = args.compactOutput !== false;
    const baseTab = await resolveTargetTab(args.tabId);
    let currentTabId = baseTab.id;

    const summaries = [];
    let lastContentResult = null;
    let lastMeta =
      isHudTabPermitted(baseTab.url, settings) &&
      (!baseTab.pendingUrl || isHudTabPermitted(baseTab.pendingUrl, settings))
        ? { title: baseTab.title || "", url: baseTab.url || "" }
        : {};

    const requestDeadline = Date.now() + PAUSE_WAIT_LIMIT_MS;
    for (let i = 0; i < steps.length; i += 1) {
      await waitIfPausedOrAbort(`Workflow at step #${i + 1}`, requestDeadline);
      const step = steps[i];
      const subTool = `browser_${step.action}`;
      const subArgs = { ...(step.params || {}), tabId: step.params?.tabId || currentTabId };

      try {
        const res = await executeTool(subTool, subArgs, {
          skipApproval: true,
          workflowProgress: { current: i + 1, total: steps.length },
        });
        if (res?.tabId) currentTabId = res.tabId;
        if (res?.url) lastMeta.url = res.url;
        if (res?.title) lastMeta.title = res.title;

        const isPayloadStep = step.action === "snapshot" || step.action === "read_page";
        if (isPayloadStep) {
          lastContentResult = res;
        }
        summaries.push({
          step: i + 1,
          action: step.action,
          ok: true,
          ...(compactOutput ? {} : { result: res }),
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        summaries.push({ step: i + 1, action: step.action, ok: false, error: msg });
        if (stopOnError) {
          return {
            ok: false,
            tabId: currentTabId,
            completedSteps: i,
            totalSteps: steps.length,
            failedStep: i + 1,
            error: msg,
            steps: summaries,
            ...lastMeta,
          };
        }
      }
    }

    let closedTabOnDone = false;
    if (args.closeTabOnDone === true && currentTabId) {
      const { managedIds } = await reconcileManagedTabs();
      if (managedIds.includes(currentTabId)) {
        const removed = await safeRemoveTabs([currentTabId]);
        closedTabOnDone = removed.includes(currentTabId);
        await broadcastState();
      }
    }

    if (!closedTabOnDone && currentTabId) {
      const liveTab = await chrome.tabs.get(currentTabId).catch(() => null);
      if (
        liveTab &&
        isHudTabPermitted(liveTab.url, settings) &&
        (!liveTab.pendingUrl || isHudTabPermitted(liveTab.pendingUrl, settings))
      ) {
        if (liveTab.url) lastMeta.url = liveTab.url;
        if (liveTab.title) lastMeta.title = liveTab.title;
      } else {
        lastMeta = {};
      }
    }

    return {
      ok: summaries.every((s) => s.ok),
      tabId: currentTabId,
      ...(closedTabOnDone ? { closedTabOnDone: true } : {}),
      completedSteps: summaries.filter((s) => s.ok).length,
      totalSteps: steps.length,
      ...lastMeta,
      steps: summaries,
      ...(lastContentResult ? { finalOutput: lastContentResult.compactText || lastContentResult } : {}),
    };
  }

  if (tool === "browser_batch_read") {
    const urls = Array.isArray(args.urls) ? args.urls : [];
    for (const u of urls) {
      assertUrlPermitted(u, settings);
    }
    const maxChars = Math.min(Math.max(Number(args.maxCharsPerUrl) || 4000, 500), 15000);
    const concurrency = Math.min(Math.max(Math.floor(Number(args.concurrency) || 2), 1), 3);
    const selector = args.selector || "";
    const results = new Array(urls.length);
    let cursor = 0;
    let abortReason = "";
    const requestDeadline = Date.now() + PAUSE_WAIT_LIMIT_MS;

    const worker = async () => {
      while (cursor < urls.length) {
        const idx = cursor;
        cursor += 1;
        const targetUrl = urls[idx];
        if (abortReason) {
          results[idx] = { url: targetUrl, ok: false, error: abortReason };
          continue;
        }
        try {
          await waitIfPausedOrAbort("browser_batch_read", requestDeadline);
        } catch (err) {
          abortReason = err instanceof Error ? err.message : String(err);
          results[idx] = { url: targetUrl, ok: false, error: abortReason };
          continue;
        }
        let createdTab = null;
        try {
          createdTab = await chrome.tabs.create({ url: targetUrl, active: false });
          await ensureAntigravityTabGroup(createdTab.id, settings);
          const loaded = await waitForTabComplete(createdTab.id, 18_000);
          try {
            await waitIfPausedOrAbort("browser_batch_read", requestDeadline);
          } catch (err) {
            abortReason = abortReason || (err instanceof Error ? err.message : String(err));
            throw err;
          }
          assertTabAccessible(loaded, settings);
          const extracted = await runInTab(createdTab.id, injectedReadPage, [
            { selector, maxChars, offset: 0 },
          ]);
          results[idx] = {
            ok: true,
            url: extracted.url || targetUrl,
            title: extracted.title || "",
            returnedChars: extracted.returnedChars,
            truncated: extracted.truncated,
            text: extracted.text,
          };
        } catch (err) {
          results[idx] = {
            ok: false,
            url: targetUrl,
            error: err instanceof Error ? err.message : String(err),
          };
        } finally {
          if (createdTab?.id) {
            await chrome.tabs.remove(createdTab.id).catch(() => {});
          }
        }
      }
    };

    await Promise.all(Array.from({ length: Math.min(concurrency, urls.length) }, () => worker()));
    return {
      ok: !abortReason,
      ...(abortReason ? { aborted: true, error: abortReason } : {}),
      count: results.length,
      pages: results,
    };
  }

  if (tool === "browser_open_tab") {
    assertUrlPermitted(args.url, settings);

    const evictedTabIds = await enforceAiTabCapBeforeOpen(settings);
    const shouldActivate = settings.backgroundTabs ? false : args.active !== false;
    const created = await chrome.tabs.create({
      url: args.url,
      active: shouldActivate,
    });
    const prevManaged = await getManagedAiTabIds();
    await saveManagedAiTabIds([...prevManaged, created.id]);
    await ensureAntigravityTabGroup(created.id, settings);
    await broadcastState();
    const finalTab = args.waitForLoad === false ? created : await waitForTabComplete(created.id);
    assertUrlPermitted(finalTab?.url || args.url, settings);
    if (finalTab?.pendingUrl) {
      assertUrlPermitted(finalTab.pendingUrl, settings);
    }
    await maybeShowHud(finalTab.id, settings, "已打开新标签页", "Opened tab", "Открыта вкладка");
    return {
      ok: true,
      tabId: finalTab.id,
      windowId: finalTab.windowId,
      active: shouldActivate,
      ...(evictedTabIds.length > 0 ? { evictedTabIds } : {}),
      title: finalTab.title || "",
      url: finalTab.url || args.url,
    };
  }

  if (tool === "browser_switch_tab") {
    const existing = await chrome.tabs.get(args.tabId);
    assertTabAccessible(existing, settings);

    const tab = await chrome.tabs.update(args.tabId, { active: true });
    if (tab?.windowId) {
      await chrome.windows.update(tab.windowId, { focused: true }).catch(() => {});
    }
    return { ok: true, tabId: tab.id, title: tab.title || "", url: tab.url || "" };
  }

  if (tool === "browser_close_tab") {
    const existing = await chrome.tabs.get(args.tabId);
    assertTabAccessible(existing, settings);

    await safeRemoveTabs([args.tabId]);
    await broadcastState();
    return { ok: true, closedTabId: args.tabId };
  }

  const tab = await resolveTargetTab(args.tabId);

  const hudExtra = { progress: workflowProgress };

  if (tool === "browser_navigate") {
    assertTabAccessible(tab, settings);
    assertUrlPermitted(args.url, settings);

    await ensureAntigravityTabGroup(tab.id, settings);
    await chrome.tabs.update(tab.id, { url: args.url });
    const finalTab = args.waitForLoad === false ? await chrome.tabs.get(tab.id) : await waitForTabComplete(tab.id);
    assertUrlPermitted(finalTab?.url || args.url, settings);
    if (finalTab?.pendingUrl) {
      assertUrlPermitted(finalTab.pendingUrl, settings);
    }
    await maybeShowHud(finalTab.id, settings, "正在导航页面", "Navigated page", "Переход на страницу", hudExtra);
    return { ok: true, tabId: finalTab.id, title: finalTab.title || "", url: finalTab.url || args.url };
  }

  if (tool === "browser_go_back") {
    assertTabAccessible(tab, settings);
    await ensureAntigravityTabGroup(tab.id, settings);
    await chrome.tabs.goBack(tab.id);
    const finalTab = await waitForTabComplete(tab.id, 10_000);
    assertTabAccessible(finalTab, settings);
    await maybeShowHud(finalTab.id, settings, "已返回上一页", "Navigated back", "Назад по истории", hudExtra);
    return { ok: true, tabId: finalTab.id, title: finalTab.title || "", url: finalTab.url || "" };
  }

  if (tool === "browser_go_forward") {
    assertTabAccessible(tab, settings);
    await ensureAntigravityTabGroup(tab.id, settings);
    await chrome.tabs.goForward(tab.id);
    const finalTab = await waitForTabComplete(tab.id, 10_000);
    assertTabAccessible(finalTab, settings);
    await maybeShowHud(finalTab.id, settings, "已前进下一页", "Navigated forward", "Вперёд по истории", hudExtra);
    return { ok: true, tabId: finalTab.id, title: finalTab.title || "", url: finalTab.url || "" };
  }

  if (tool === "browser_reload") {
    assertTabAccessible(tab, settings);
    await ensureAntigravityTabGroup(tab.id, settings);
    await chrome.tabs.reload(tab.id, { bypassCache: Boolean(args.bypassCache) });
    const finalTab = await waitForTabComplete(tab.id, 15_000);
    assertTabAccessible(finalTab, settings);
    await maybeShowHud(finalTab.id, settings, "已刷新页面", "Reloaded page", "Обновление страницы", hudExtra);
    return { ok: true, tabId: finalTab.id, title: finalTab.title || "", url: finalTab.url || "" };
  }

  // All page-inspection and DOM-interaction tools enforce strict http(s) + denylist check
  assertTabAccessible(tab, settings);
  await ensureAntigravityTabGroup(tab.id, settings);

  if (tool === "browser_screenshot") {
    if (!tab.active) {
      await chrome.tabs.update(tab.id, { active: true });
      await new Promise((r) => setTimeout(r, 120));
    }
    const assertActiveTarget = async () => {
      const [activeNow] = await chrome.tabs.query({ windowId: tab.windowId, active: true });
      if (!activeNow || activeNow.id !== tab.id) {
        throw new Error(
          `Screenshot aborted because the active tab changed during capture (expected tab ${tab.id}).`
        );
      }
      assertTabAccessible(activeNow, settings);
      return activeNow;
    };
    const format = args.format === "jpeg" ? "jpeg" : "png";
    let annotatedCount = null;
    let dataUrl;
    let capturedTab;
    if (args.annotate === true) {
      try {
        let somRes = await runInTab(tab.id, injectedSetOfMarkShow, [
          { accentColor: settings.accentColor || "violet" },
        ]);
        if (Number(somRes?.totalRefs ?? 0) === 0) {
          await runInTab(tab.id, injectedSnapshot, [{ includeViewportOnly: true, compact: true }]);
          somRes = await runInTab(tab.id, injectedSetOfMarkShow, [
            { accentColor: settings.accentColor || "violet" },
          ]);
        }
        annotatedCount = Number(somRes?.count ?? 0);
        await new Promise((r) => setTimeout(r, 70));
        capturedTab = await assertActiveTarget();
        dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
          format,
          ...(format === "jpeg" ? { quality: Math.min(Math.max(Number(args.quality) || 85, 10), 100) } : {}),
        });
      } finally {
        await runInTab(tab.id, injectedSetOfMarkHide, []).catch(() => {});
      }
    } else {
      capturedTab = await assertActiveTarget();
      dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
        format,
        ...(format === "jpeg" ? { quality: Math.min(Math.max(Number(args.quality) || 85, 10), 100) } : {}),
      });
    }
    const base64 = dataUrl.replace(/^data:image\/[a-z]+;base64,/, "");
    await maybeShowHud(capturedTab.id, settings, "已捕获页面截图", "Captured screenshot", "Снят скриншот", hudExtra);
    return {
      ok: true,
      tabId: capturedTab.id,
      title: capturedTab.title || "",
      url: capturedTab.url || "",
      mimeType: format === "jpeg" ? "image/jpeg" : "image/png",
      ...(annotatedCount != null ? { annotatedCount } : {}),
      dataBase64: base64,
    };
  }

  if (tool === "browser_snapshot") {
    await maybeShowHud(tab.id, settings, "正在分析页面交互元素", "Scanning page structure", "Сканирую страницу", hudExtra);
    const res = await runInTab(tab.id, injectedSnapshot, [args]);
    return { ok: true, tabId: tab.id, ...res };
  }

  if (tool === "browser_read_page") {
    await maybeShowHud(tab.id, settings, "正在读取页面正文", "Reading page text", "Читаю текст страницы", hudExtra);
    const res = await runInTab(tab.id, injectedReadPage, [args]);
    return { ok: true, tabId: tab.id, ...res };
  }

  if (tool === "browser_click") {
    const target = args.ref || args.selector;
    const beforeUrl = tab.url || "";
    await maybeShowHud(tab.id, settings, `点击元素 ${target}`, `Click ${target}`, `Клик: ${target}`, hudExtra);
    const res = await runInTab(tab.id, injectedClick, [args]);
    await new Promise((r) => setTimeout(r, 150));
    const afterTab = await chrome.tabs.get(tab.id).catch(() => null);
    if (afterTab && (afterTab.status === "loading" || (afterTab.url && afterTab.url !== beforeUrl))) {
      const loadedTab = await waitForTabComplete(tab.id, 10_000).catch(() => afterTab);
      assertTabAccessible(loadedTab || afterTab, settings);
      return {
        ...res,
        tabId: tab.id,
        navigated: true,
        url: loadedTab?.url || afterTab.url || res.url,
        title: loadedTab?.title || afterTab.title || "",
      };
    }
    return { ...res, tabId: tab.id };
  }

  if (tool === "browser_type") {
    const target = args.ref || args.selector;
    await maybeShowHud(tab.id, settings, `正在输入内容 → ${target}`, `Type → ${target}`, `Ввод → ${target}`, hudExtra);
    const res = await runInTab(tab.id, injectedType, [args]);
    return { ...res, tabId: tab.id };
  }

  if (tool === "browser_fill_form") {
    const count = args.fields?.length || 0;
    await maybeShowHud(
      tab.id,
      settings,
      `正在填写表单（${count} 项）`,
      `Fill form (${count} fields)`,
      `Заполнение формы (${count})`,
      hudExtra
    );
    const res = await runInTab(tab.id, injectedFillForm, [args]);
    return { ...res, tabId: tab.id };
  }

  if (tool === "browser_select") {
    const target = args.ref || args.selector;
    await maybeShowHud(tab.id, settings, `选择下拉项 → ${target}`, `Select → ${target}`, `Выбор → ${target}`, hudExtra);
    const res = await runInTab(tab.id, injectedSelect, [args]);
    return { ...res, tabId: tab.id };
  }

  if (tool === "browser_press_key") {
    await maybeShowHud(tab.id, settings, `模拟按键 ${args.key}`, `Key ${args.key}`, `Клавиша ${args.key}`, hudExtra);
    const res = await runInTab(tab.id, injectedPressKey, [args]);
    return { ...res, tabId: tab.id };
  }

  if (tool === "browser_hover") {
    const target = args.ref || args.selector;
    await maybeShowHud(tab.id, settings, `悬停元素 ${target}`, `Hover ${target}`, `Наведение: ${target}`, hudExtra);
    const res = await runInTab(tab.id, injectedHover, [args]);
    return { ...res, tabId: tab.id };
  }

  if (tool === "browser_scroll") {
    await maybeShowHud(tab.id, settings, "滚动浏览页面", "Scroll page", "Прокрутка страницы", hudExtra);
    const res = await runInTab(tab.id, injectedScroll, [args]);
    return { ...res, tabId: tab.id };
  }

  if (tool === "browser_wait_for") {
    if (args.delayMs && !args.text && !args.textGone && !args.selector) {
      const ms = Math.min(Math.max(Number(args.delayMs) || 500, 100), 15_000);
      await new Promise((r) => setTimeout(r, ms));
      return { ok: true, tabId: tab.id, waitedMs: ms };
    }
    const timeoutMs = Math.min(Math.max(Number(args.timeoutMs) || 10_000, 500), 20_000);
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const check = await runInTab(tab.id, injectedCheckWaitCondition, [args]);
      if (check?.matched) {
        return { ok: true, tabId: tab.id, ...check };
      }
      await new Promise((r) => setTimeout(r, 250));
    }
    throw new Error(`Wait condition timed out after ${timeoutMs}ms.`);
  }

  throw new Error(`Unsupported tool: ${tool}`);
}

function stopHeartbeat() {
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
}

function closeCurrentSocket(reason = "") {
  stopHeartbeat();
  if (socket) {
    const old = socket;
    socket = null;
    try {
      old.close(1000, reason || "User disconnected");
    } catch {}
  }
}

function disconnectBridge(reason = "") {
  connectEpoch += 1;
  closeCurrentSocket(reason);
}

async function connectBridge({ silent = false } = {}) {
  const [settings, state] = await Promise.all([getSettings(), getRuntimeState()]);
  if (state.killSwitchActive) {
    throw new Error("Kill Switch is active. Release Kill Switch before connecting.");
  }
  if (!settings.token || settings.token.trim().length < 16) {
    throw new Error("Please enter the Pairing Token from your local MCP server first.");
  }
  const port = Number(settings.port) || 18765;
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error("Port must be an integer between 1024 and 65535.");
  }

  if (socket && socket.readyState === WebSocket.OPEN) {
    return { ok: true, alreadyConnected: true };
  }

  const epoch = ++connectEpoch;
  closeCurrentSocket("Reconnecting");
  await updateRuntimeState({
    connecting: !silent,
    ...(silent ? {} : { lastError: "", manuallyDisconnected: false }),
  });

  if (epoch !== connectEpoch) {
    return { ok: false, aborted: true };
  }

  const latestState = await getRuntimeState();
  if (epoch !== connectEpoch || latestState.killSwitchActive || (silent && latestState.manuallyDisconnected)) {
    return { ok: false, aborted: true };
  }

  closeCurrentSocket("Reconnecting");

  // STRICT SECURITY INVARIANT: Connect ONLY to 127.0.0.1 loopback, never pass token in URL
  const wsUrl = `ws://127.0.0.1:${port}/bridge`;
  const ws = new WebSocket(wsUrl);
  socket = ws;

  ws.addEventListener("open", () => {
    if (socket !== ws) {
      try {
        ws.close(1000, "Stale socket");
      } catch {}
      return;
    }
    ws.send(
      JSON.stringify({
        type: "auth",
        token: settings.token.trim(),
        version: chrome.runtime.getManifest().version,
      })
    );
  });

  ws.addEventListener("message", async (event) => {
    let msg;
    try {
      msg = JSON.parse(String(event.data || ""));
    } catch {
      return;
    }

    if (msg.type === "auth_ok") {
      if (socket !== ws) return;
      const liveState = await getRuntimeState();
      if (socket !== ws) return;
      if (liveState.killSwitchActive || liveState.manuallyDisconnected) {
        disconnectBridge("Aborted by Kill Switch or Disconnect");
        return;
      }
      await updateRuntimeState({
        connected: true,
        connecting: false,
        manuallyDisconnected: false,
        lastError: "",
        connectedAt: new Date().toISOString(),
      });
      await chrome.alarms.create(RECONNECT_ALARM, { periodInMinutes: 0.5 });
      stopHeartbeat();
      heartbeatTimer = setInterval(() => {
        if (socket === ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: "ping", ts: Date.now() }));
        }
      }, 20_000);
      return;
    }

    if (msg.type === "auth_error") {
      if (socket !== ws) return;
      await updateRuntimeState({
        connected: false,
        connecting: false,
        lastError: msg.error || "Invalid Pairing Token.",
      });
      if (socket !== ws) return;
      disconnectBridge("Auth failed");
      return;
    }

    if (msg.type === "request" && msg.id != null) {
      if (socket !== ws) return;
      const started = Date.now();
      try {
        const result = await executeTool(msg.tool, msg.args);
        if (socket === ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: "response", id: msg.id, ok: true, result }));
        }
        if (msg.tool !== "browser_status") {
          // Pass execution result so password inputs targeted by ref are guaranteed redacted
          const safeArgs = redactArgsForAudit(msg.tool, msg.args, result);
          await appendAuditLog({
            tool: msg.tool,
            ok: true,
            durationMs: Date.now() - started,
            args: safeArgs,
            tabId: result?.tabId ?? msg.args?.tabId ?? null,
            url: result?.url || "",
          });
        }
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : String(err);
        if (socket === ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: "response", id: msg.id, ok: false, error: errMsg }));
        }
        const safeArgs = redactArgsForAudit(msg.tool, msg.args);
        await appendAuditLog({
          tool: msg.tool,
          ok: false,
          durationMs: Date.now() - started,
          args: safeArgs,
          error: errMsg,
        });
      }
    }
  });

  ws.addEventListener("close", async (ev) => {
    if (socket === ws) {
      socket = null;
      stopHeartbeat();
      const superseded = typeof ev.reason === "string" && ev.reason.includes("Superseded");
      if (superseded) {
        await chrome.alarms.clear(RECONNECT_ALARM).catch(() => {});
      }
      const cur = await getRuntimeState();
      await updateRuntimeState({
        connected: false,
        connecting: false,
        connectedAt: null,
        ...(superseded ? { manuallyDisconnected: true } : {}),
        lastError:
          cur.lastError ||
          (superseded
            ? "Another browser extension connected to the local MCP bridge. Click Connect to switch back."
            : ev.code === 4003
              ? "Pairing Token verification failed"
              : silent
                ? ""
                : ev.reason || ""),
      });
    }
  });

  ws.addEventListener("error", async () => {
    if (socket === ws) {
      await updateRuntimeState({
        connected: false,
        connecting: false,
        ...(silent
          ? {}
          : {
              lastError: `Cannot reach local MCP server at 127.0.0.1:${port}. Ensure Antigravity / MCP server is running.`,
            }),
      });
    }
  });

  return { ok: true };
}

async function triggerKillSwitch() {
  disconnectBridge("Kill Switch activated");
  await updateRuntimeState({
    connected: false,
    connecting: false,
    paused: false,
    killSwitchActive: true,
    pendingApproval: null,
    lastError: "Kill Switch active: local bridge disconnected and all AI actions blocked.",
  });
  for (const [, waiter] of pendingApprovals) {
    await waiter.resolve(false);
  }
  await clearHudOnActiveTabs();
  await chrome.alarms.clear(RECONNECT_ALARM);
  await saveSettings({ autoConnect: false });
  await appendAuditLog({
    tool: "KILL_SWITCH",
    ok: true,
    args: { action: "disconnected_all" },
  });
}

// Synchronous top-level MV3 listeners
chrome.runtime.onInstalled.addListener(async () => {
  await chrome.sidePanel?.setPanelBehavior?.({ openPanelOnActionClick: true })?.catch?.(() => {});
  const { settings } = await chrome.storage.local.get("settings");
  if (!settings) {
    await chrome.storage.local.set({ settings: DEFAULT_SETTINGS });
  }
  const merged = await getSettings();
  await syncIdleCleanupAlarm(merged.idleCloseMinutes);
  await chrome.alarms.create(AUDIT_PRUNE_ALARM, { periodInMinutes: 30 }).catch(() => {});
  await pruneStoredAuditLogs().catch(() => {});
  if (merged.autoConnect && merged.token) {
    await chrome.alarms.create(RECONNECT_ALARM, { periodInMinutes: 0.5 }).catch(() => {});
    await connectBridge({ silent: true }).catch(() => {});
  }
});

chrome.runtime.onStartup.addListener(async () => {
  await chrome.alarms.create(AUDIT_PRUNE_ALARM, { periodInMinutes: 30 }).catch(() => {});
  await pruneStoredAuditLogs().catch(() => {});
  const [settings, state] = await Promise.all([getSettings(), getRuntimeState()]);
  await syncIdleCleanupAlarm(settings.idleCloseMinutes);
  if (!state.killSwitchActive && !state.manuallyDisconnected && settings.autoConnect && settings.token) {
    await chrome.alarms.create(RECONNECT_ALARM, { periodInMinutes: 0.5 }).catch(() => {});
    await connectBridge({ silent: true }).catch(() => {});
  }
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
  const prev = await getManagedAiTabIds();
  if (prev.includes(tabId)) {
    await saveManagedAiTabIds(prev.filter((id) => id !== tabId));
    await broadcastState();
  }
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === AUDIT_PRUNE_ALARM) {
    const before = (await chrome.storage.local.get({ auditLogs: [] })).auditLogs.length;
    const after = (await pruneStoredAuditLogs()).length;
    if (after !== before) {
      await broadcastState();
    }
    return;
  }
  if (alarm.name === IDLE_TAB_CLEANUP_ALARM) {
    const [settings, { lastToolActivityAt = 0 }] = await Promise.all([
      getSettings(),
      chrome.storage.session.get({ lastToolActivityAt: 0 }),
    ]);
    if (!settings.idleCloseMinutes || settings.idleCloseMinutes <= 0) {
      await syncIdleCleanupAlarm(0);
      return;
    }
    const { managedIds } = await reconcileManagedTabs();
    if (managedIds.length === 0) return;
    if (lastToolActivityAt > 0 && Date.now() - lastToolActivityAt >= settings.idleCloseMinutes * 60_000) {
      await closeAllAiTabs({ includeGroupTabs: false, reason: "idle" });
    }
    return;
  }
  if (alarm.name !== RECONNECT_ALARM) return;
  const [settings, state] = await Promise.all([getSettings(), getRuntimeState()]);
  if (state.killSwitchActive || state.manuallyDisconnected || !settings.autoConnect || !settings.token) return;
  if (!socket || socket.readyState === WebSocket.CLOSED) {
    await connectBridge({ silent: true }).catch(() => {});
  }
});

chrome.runtime.onConnect.addListener((port) => {
  if (port.name === "sidepanel-keepalive") {
    port.onDisconnect.addListener(() => {});
  }
});

const TAB_ALLOWED_MESSAGES = new Set(["HUD_PAUSE", "HUD_RESUME", "HUD_ABORT"]);

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    try {
      if (sender?.id !== chrome.runtime.id) {
        sendResponse({ ok: false, error: "Unauthorized message sender." });
        return;
      }
      if (sender.tab && !TAB_ALLOWED_MESSAGES.has(message?.type)) {
        sendResponse({ ok: false, error: `Message type "${message?.type}" is not allowed from tab scripts.` });
        return;
      }
      if (message?.type === "GET_STATE") {
        const [settings, runtimeState, aiTabStats] = await Promise.all([
          getSettings(),
          getRuntimeState(),
          getAiTabStats(),
        ]);
        const auditLogs = await pruneStoredAuditLogs(settings.auditRetentionHours);
        sendResponse({
          ok: true,
          settings: {
            ...publicSettingsView(settings),
            token: settings.token, // sent once on initial panel hydration
          },
          runtimeState: {
            ...runtimeState,
            aiTabCount: aiTabStats.closeableCount,
            managedAiTabCount: aiTabStats.managedCount,
          },
          auditLogs: auditLogs.slice(0, 60),
          extensionId: getBridgeOriginExtensionId(),
        });
        return;
      }

      if (message?.type === "SAVE_SETTINGS") {
        const next = await saveSettings(message.payload || {});
        if (message.payload?.idleCloseMinutes !== undefined) {
          await syncIdleCleanupAlarm(next.idleCloseMinutes);
        }
        if (message.payload?.autoConnect === false) {
          await chrome.alarms.clear(RECONNECT_ALARM);
        } else if (message.payload?.autoConnect === true && next.token) {
          await chrome.alarms.create(RECONNECT_ALARM, { periodInMinutes: 0.5 }).catch(() => {});
        }
        if (message.payload?.auditRetentionHours !== undefined) {
          await pruneStoredAuditLogs(next.auditRetentionHours);
          await broadcastState();
        }
        if (
          message.payload?.hudStyle !== undefined ||
          message.payload?.cursorStyle !== undefined ||
          message.payload?.accentColor !== undefined
        ) {
          const live = await getRuntimeState();
          if (live.connected && !live.killSwitchActive && !live.paused) {
            await previewHudOnActiveTabs(next);
          }
        }
        sendResponse({ ok: true, settings: publicSettingsView(next) });
        return;
      }

      if (message?.type === "CLOSE_AI_TABS") {
        const res = await closeAllAiTabs({ includeGroupTabs: true, reason: "manual" });
        sendResponse(res);
        return;
      }

      if (message?.type === "CONNECT") {
        const existingSettings = await getSettings();
        const candidateToken =
          typeof message.payload?.token === "string" ? message.payload.token.trim() : existingSettings.token;
        if (!candidateToken || candidateToken.length < 16) {
          throw new Error("Please enter the Pairing Token from your local MCP server first.");
        }
        const candidatePort =
          message.payload?.port !== undefined ? Number(message.payload.port) : Number(existingSettings.port) || 18765;
        if (!Number.isInteger(candidatePort) || candidatePort < 1024 || candidatePort > 65535) {
          throw new Error("Port must be an integer between 1024 and 65535.");
        }
        if (message.payload) {
          await saveSettings(message.payload);
        }
        await updateRuntimeState({ killSwitchActive: false, paused: false, manuallyDisconnected: false });
        const res = await connectBridge({ silent: false });
        sendResponse(res);
        return;
      }

      if (message?.type === "DISCONNECT") {
        await chrome.alarms.clear(RECONNECT_ALARM);
        disconnectBridge("Disconnected by user");
        await clearHudOnActiveTabs();
        await updateRuntimeState({
          connected: false,
          connecting: false,
          paused: false,
          manuallyDisconnected: true,
          lastError: "",
        });
        sendResponse({ ok: true });
        return;
      }

      if (message?.type === "HUD_PAUSE" || message?.type === "PAUSE_AI") {
        const state = await updateRuntimeState({ paused: true });
        if (state.connected && !state.killSwitchActive) {
          await syncHudPauseStateOnActiveTabs(true);
        }
        await appendAuditLog({ tool: "PAUSE_AI", ok: true, args: { source: message.type } });
        sendResponse({ ok: true });
        return;
      }

      if (message?.type === "HUD_RESUME" || message?.type === "RESUME_AI") {
        const state = await updateRuntimeState({ paused: false });
        if (state.connected && !state.killSwitchActive) {
          await syncHudPauseStateOnActiveTabs(false);
        }
        await appendAuditLog({ tool: "RESUME_AI", ok: true, args: { source: message.type } });
        sendResponse({ ok: true });
        return;
      }

      if (message?.type === "KILL_SWITCH" || message?.type === "HUD_ABORT") {
        await triggerKillSwitch();
        sendResponse({ ok: true });
        return;
      }

      if (message?.type === "RELEASE_KILL_SWITCH") {
        await updateRuntimeState({ killSwitchActive: false, lastError: "" });
        sendResponse({ ok: true });
        return;
      }

      if (message?.type === "RESOLVE_APPROVAL") {
        const waiter = pendingApprovals.get(message.approvalId);
        if (waiter) {
          await waiter.resolve(Boolean(message.approved));
        }
        sendResponse({ ok: true });
        return;
      }

      if (message?.type === "CLEAR_LOGS") {
        await chrome.storage.local.set({ auditLogs: [] });
        await broadcastState();
        sendResponse({ ok: true });
        return;
      }

      sendResponse({ ok: false, error: `Unknown message type: ${message?.type}` });
    } catch (err) {
      sendResponse({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  })();
  return true;
});
