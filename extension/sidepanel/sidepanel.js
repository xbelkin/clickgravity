/**
 * Antigravity-Chrome (Antigravity Net.Coffee Extension) — Side Panel Controller
 * Pure event-driven multilingual UI (ru / en / zh), zero inline scripts, strict CSP compliant.
 */

const keepalivePort = chrome.runtime.connect({ name: "sidepanel-keepalive" });
keepalivePort.onDisconnect.addListener(() => {});

const I18N = {
  zh: {
    sub: "ClickGravity 浏览器桥接",
    langBtn: "Switch language (RU / EN / 中文)",
    details: "连接设置",
    full: "允许点击、输入、登录与标签管理。",
    confirm: "读取页面免审批，点击、输入与导航需批准。",
    readonly: "仅允许读取页面、快照与截图。",
    auditNote: "密码字段自动脱敏",
    dismiss: "收起提示",
    statusOnline: "已连接",
    statusPaused: "已暂停",
    statusConnecting: "连接中...",
    statusOffline: "未连接",
    statusStopped: "已急停",
    pauseBtn: "⏸ 接管",
    resumeBtn: "▶ 恢复 AI",
    kill: "急停 AI 控制",
    releaseKill: "解除急停",
    qsTitle: "试试你的第一条指令",
    qsDesc: "复制后，发给已连接的 MCP 客户端。",
    qsPrompt: "你现在试着控制我Chrome浏览器，打开ip.net.coffee，看看我有哪些出口IP，以及延迟情况。",
    qsCopy: "复制提示词",
    qsCopied: "已复制提示词",
    qsShowAgain: "查看示例提示词",
    approvalTitle: "待人工审批操作",
    approvalBadge: "需确认",
    approve: "允许执行",
    deny: "拒绝",
    ffPermTitle: "网站访问权限（Firefox）",
    ffPermDesc: "Firefox 需要一次性确认扩展访问网页的权限。",
    ffPermBtn: "授予网站访问权限",
    ffPermGranted: "✓ 已授权网站访问",
    secConn: "本机 MCP 配对",
    port: "回环端口",
    extId: "扩展 ID（可选绑定）",
    copy: "复制",
    copied: "已复制",
    token: "配对密钥 · Pairing Token",
    tokenStepPending: "第 1 步",
    tokenStepDone: "已配对",
    tokenHintPrefix: "粘贴 64 位密钥，或运行 ",
    tokenHintSuffix: " 获取。",
    tokenPlaceholder: "粘贴 64 位密钥",
    show: "显示",
    hide: "隐藏",
    autoConnect: "断线时自动重连",
    connect: "连接本机 MCP",
    disconnect: "断开连接",
    secGuard: "自动化与安全",
    guardBadge: "Manifest V3",
    mode: "控制权限模式",
    modeFull: "完全控制",
    modeConfirm: "操作前审批",
    modeReadonly: "只读观察",
    tabGroup: "自动归入标签组",
    maxTabs: "AI 标签上限",
    maxTabs1: "1 个",
    maxTabs2: "2 个",
    maxTabs3: "3 个（默认）",
    maxTabs5: "5 个",
    maxTabsUnlimited: "不限制",
    idleClose: "空闲自动关闭",
    idleOff: "关闭（手动）",
    idle5m: "5 分钟",
    idle15m: "15 分钟",
    idle30m: "30 分钟",
    tabCapHint: "超出自动关闭最早 AI 标签",
    tabCapHintUnlimited: "不限制数量 · 可随时一键清理",
    closeAiTabs: "关闭 AI 标签",
    closedAiTabs: "✓ 已关闭 AI 标签",
    bgTabs: "后台打开 AI 标签（不抢当前焦点）",
    hud: "显示 AI 光标、边框与面板（Esc 急停）",
    hudStyle: "HUD 面板风格",
    hudNotch: "A · 顶部灵动岛",
    hudInstrument: "C · 底部仪表条",
    hudCorner: "D · 右下角卡片",
    cursorStyle: "光标样式",
    curClassic: "箭头 + AI",
    curHalo: "光晕白箭",
    curGhost: "透明描边",
    curReticle: "战术准星",
    accentColor: "主题色",
    col_violet: "霓虹紫",
    col_blue: "电光蓝",
    col_teal: "青碧绿",
    col_green: "翡翠绿",
    col_orange: "琥珀橙",
    col_red: "霓虹红",
    col_pink: "赛博粉",
    col_graphite: "曜石黑",
    col_gx_crimson: "GX 猩红",
    col_gx_vapor: "GX 蒸汽波",
    col_gx_subzero: "GX 极冰蓝",
    col_gx_acid: "GX 酸性绿",
    paymentGuard: "拦截网银与收银台操作",
    denylist: "域名访问规则（每行一个）",
    domainModeDeny: "黑名单 · 禁止",
    domainModeAllow: "白名单 · 仅允许",
    domainPlaceholderDeny: "bank.example.com\nvault.bitwarden.com",
    domainPlaceholderAllow: "github.com\nlocalhost",
    savePolicy: "保存安全策略",
    saved: "✓ 已保存",
    prefSaved: "✓ 选项已自动保存",
    secAudit: "本地审计日志",
    auditRetention: "自动清理",
    ret1h: "保留 1 小时",
    ret8h: "保留 8 小时",
    ret1d: "保留 1 天",
    ret7d: "保留 7 天",
    ret30d: "保留 30 天",
    retManual: "手动清理",
    auditRetentionSaved: "密码字段自动脱敏 · 已更新自动清理",
    exportLogs: "导出",
    clearLogs: "清空",
    emptyLogs: "暂无调用记录。AI 每次操作都会在此留痕。",
    footer: "安全硬边界：零 Shell · 零文件写入 · 零动态求值 · 零公网穿透 · 零自动热更新",
  },
  en: {
    sub: "ClickGravity Browser Bridge",
    langBtn: "Переключить язык (RU / EN / 中文)",
    details: "Connection settings",
    full: "Allow clicks, typing, sign-in and tab management.",
    confirm: "Read freely. Approve clicks, typing and navigation.",
    readonly: "Allow page reads, snapshots and screenshots only.",
    auditNote: "Password fields are redacted.",
    dismiss: "Dismiss prompt",
    statusOnline: "Connected",
    statusPaused: "Paused",
    statusConnecting: "Connecting...",
    statusOffline: "Disconnected",
    statusStopped: "Kill Switch",
    pauseBtn: "⏸ Pause",
    resumeBtn: "▶ Resume AI",
    kill: "Stop AI control",
    releaseKill: "Release stop",
    qsTitle: "Try your first command",
    qsDesc: "Copy this prompt into your connected MCP client.",
    qsPrompt: "Now try controlling my Chrome browser, open ip.net.coffee, and check my exit IPs and latency.",
    qsCopy: "Copy prompt",
    qsCopied: "Prompt copied",
    qsShowAgain: "Show sample prompt",
    approvalTitle: "Action Approval Required",
    approvalBadge: "Confirm",
    approve: "Approve",
    deny: "Deny",
    ffPermTitle: "Website access (Firefox)",
    ffPermDesc: "Firefox requires a one-time approval for the extension to interact with web pages.",
    ffPermBtn: "Grant site access",
    ffPermGranted: "✓ Site access granted",
    secConn: "Local MCP pairing",
    port: "Loopback Port",
    extId: "Extension ID (Optional Pin)",
    copy: "Copy",
    copied: "Copied",
    token: "Pairing Token",
    tokenStepPending: "Step 1",
    tokenStepDone: "Paired",
    tokenHintPrefix: "Paste your 64-character token, or run ",
    tokenHintSuffix: " to get it.",
    tokenPlaceholder: "Paste 64-character token",
    show: "Show",
    hide: "Hide",
    autoConnect: "Reconnect automatically",
    connect: "Connect Local MCP",
    disconnect: "Disconnect",
    secGuard: "Automation & safety",
    guardBadge: "Manifest V3",
    mode: "Permission Mode",
    modeFull: "Full control",
    modeConfirm: "Confirm before actions",
    modeReadonly: "Read only",
    tabGroup: "Group tabs under",
    maxTabs: "Max AI tabs",
    maxTabs1: "1 tab",
    maxTabs2: "2 tabs",
    maxTabs3: "3 tabs (default)",
    maxTabs5: "5 tabs",
    maxTabsUnlimited: "Unlimited",
    idleClose: "Idle auto-close",
    idleOff: "Off (manual)",
    idle5m: "5 min",
    idle15m: "15 min",
    idle30m: "30 min",
    tabCapHint: "Oldest AI tab auto-closes when full",
    tabCapHintUnlimited: "No cap · close anytime in 1 click",
    closeAiTabs: "Close AI tabs",
    closedAiTabs: "✓ Closed AI tabs",
    bgTabs: "Open AI tabs in background (no focus steal)",
    hud: "Show AI cursor, HUD panel & Esc stop",
    hudStyle: "HUD panel style",
    hudNotch: "A · Top dynamic notch",
    hudInstrument: "C · Bottom instrument strip",
    hudCorner: "D · Corner widget",
    cursorStyle: "Cursor shape",
    curClassic: "Arrow + AI",
    curHalo: "Halo white",
    curGhost: "Outline",
    curReticle: "Reticle",
    accentColor: "Accent color",
    col_violet: "Violet",
    col_blue: "Blue",
    col_teal: "Teal",
    col_green: "Green",
    col_orange: "Orange",
    col_red: "Red",
    col_pink: "Pink",
    col_graphite: "Graphite",
    col_gx_crimson: "GX Crimson",
    col_gx_vapor: "GX Vaporwave",
    col_gx_subzero: "GX Subzero",
    col_gx_acid: "GX Acid",
    paymentGuard: "Block banking and checkout actions",
    denylist: "Domain rules (one per line)",
    domainModeDeny: "Denylist · Block",
    domainModeAllow: "Allowlist · Only allow",
    domainPlaceholderDeny: "bank.example.com\nvault.bitwarden.com",
    domainPlaceholderAllow: "github.com\nlocalhost",
    savePolicy: "Save Safety Policy",
    saved: "✓ Saved",
    prefSaved: "✓ Option auto-saved",
    secAudit: "Local audit log",
    auditRetention: "Auto-clean",
    ret1h: "Keep 1h",
    ret8h: "Keep 8h",
    ret1d: "Keep 1d",
    ret7d: "Keep 7d",
    ret30d: "Keep 30d",
    retManual: "Manual only",
    auditRetentionSaved: "Password fields redacted · Retention updated",
    exportLogs: "Export",
    clearLogs: "Clear",
    emptyLogs: "No tool calls yet. Every AI action is logged locally here.",
    footer: "Hard boundaries: Zero Shell · Zero File Write · Zero Eval · Zero Tunnels · Zero Auto-Update",
  },
  ru: {
    sub: "ClickGravity · мост браузера",
    langBtn: "Переключить язык (RU / EN / 中文)",
    details: "Параметры подключения",
    full: "Разрешены клики, ввод текста, вход и управление вкладками.",
    confirm: "Чтение без спроса; клики, ввод и переходы — по подтверждению.",
    readonly: "Только чтение страниц, снимки и скриншоты.",
    auditNote: "Поля паролей автоматически скрываются.",
    dismiss: "Свернуть подсказку",
    statusOnline: "Подключено",
    statusPaused: "На паузе",
    statusConnecting: "Подключение…",
    statusOffline: "Не подключено",
    statusStopped: "Экстренный стоп",
    pauseBtn: "⏸ Пауза",
    resumeBtn: "▶ Вернуть AI",
    kill: "Стоп AI",
    releaseKill: "Снять стоп",
    qsTitle: "Попробуй первую команду",
    qsDesc: "Скопируй и отправь в подключённый MCP-клиент.",
    qsPrompt: "Открой в браузере ip.net.coffee и проверь мой выходной IP и задержку.",
    qsCopy: "Скопировать",
    qsCopied: "Скопировано",
    qsShowAgain: "Показать пример команды",
    approvalTitle: "Требуется подтверждение",
    approvalBadge: "Проверка",
    approve: "Разрешить",
    deny: "Отклонить",
    ffPermTitle: "Доступ к сайтам (Firefox)",
    ffPermDesc: "Firefox требует разово подтвердить доступ расширения к веб-страницам.",
    ffPermBtn: "Разрешить доступ к сайтам",
    ffPermGranted: "✓ Доступ к сайтам выдан",
    secConn: "Локальное подключение MCP",
    port: "Локальный порт",
    extId: "ID расширения (опц.)",
    copy: "Копир.",
    copied: "Готово",
    token: "Токен подключения · Pairing Token",
    tokenStepPending: "Шаг 1",
    tokenStepDone: "Подключено",
    tokenHintPrefix: "Вставь 64-значный токен или запусти ",
    tokenHintSuffix: " в терминале.",
    tokenPlaceholder: "Вставь 64-значный токен",
    show: "Показать",
    hide: "Скрыть",
    autoConnect: "Переподключаться автоматически",
    connect: "Подключить MCP",
    disconnect: "Отключить",
    secGuard: "Автоматизация и защита",
    guardBadge: "Manifest V3",
    mode: "Режим доступа",
    modeFull: "Полный контроль",
    modeConfirm: "Подтверждать действия",
    modeReadonly: "Только чтение",
    tabGroup: "Собирать вкладки в группу",
    maxTabs: "Лимит AI-вкладок",
    maxTabs1: "1 вкладка",
    maxTabs2: "2 вкладки",
    maxTabs3: "3 вкладки (по ум.)",
    maxTabs5: "5 вкладок",
    maxTabsUnlimited: "Без лимита",
    idleClose: "Автозакрытие",
    idleOff: "Выкл (вручную)",
    idle5m: "5 минут",
    idle15m: "15 минут",
    idle30m: "30 минут",
    tabCapHint: "При лимите закрывается самая старая AI-вкладка",
    tabCapHintUnlimited: "Без лимита · можно закрыть в 1 клик",
    closeAiTabs: "Закрыть AI-вкладки",
    closedAiTabs: "✓ AI-вкладки закрыты",
    bgTabs: "Открывать AI-вкладки в фоне (не перехватывать фокус)",
    hud: "Показывать курсор, рамку и панель (Esc)",
    hudStyle: "Стиль HUD-панели",
    hudNotch: "A · Островок сверху",
    hudInstrument: "C · Микро-прибор снизу",
    hudCorner: "D · Угловой виджет",
    cursorStyle: "Форма курсора",
    curClassic: "Стрелка + AI",
    curHalo: "С нимбом",
    curGhost: "Контурная",
    curReticle: "Прицел",
    accentColor: "Цвет акцента",
    col_violet: "Фиолетовый",
    col_blue: "Синий",
    col_teal: "Бирюзовый",
    col_green: "Зелёный",
    col_orange: "Оранжевый",
    col_red: "Красный",
    col_pink: "Розовый",
    col_graphite: "Чёрный (графит)",
    col_gx_crimson: "GX Малина",
    col_gx_vapor: "GX Вейпор",
    col_gx_subzero: "GX Субзеро",
    col_gx_acid: "GX Кислота",
    paymentGuard: "Блокировать банки и страницы оплаты",
    denylist: "Правила доменов (по одному на строку)",
    domainModeDeny: "Чёрный список · Блок",
    domainModeAllow: "Белый список · Только",
    domainPlaceholderDeny: "bank.example.com\nvault.bitwarden.com",
    domainPlaceholderAllow: "github.com\nlocalhost",
    savePolicy: "Сохранить настройки",
    saved: "✓ Сохранено",
    prefSaved: "✓ Параметр автосохранён",
    secAudit: "Локальный журнал действий",
    auditRetention: "Автоочистка",
    ret1h: "1 час",
    ret8h: "8 часов",
    ret1d: "1 день",
    ret7d: "7 дней",
    ret30d: "30 дней",
    retManual: "Вручную",
    auditRetentionSaved: "Пароли скрываются · Срок хранения обновлён",
    exportLogs: "Экспорт",
    clearLogs: "Очистить",
    emptyLogs: "Записей пока нет. Все действия ИИ фиксируются здесь локально.",
    footer: "Жёсткие границы: без Shell · без записи файлов · без eval · без туннелей · без автообновлений",
  },
};

const els = {
  detailsLabel: document.getElementById("lbl-details"),
  modeDescription: document.getElementById("mode-description"),
  auditNote: document.getElementById("audit-note"),
  header: document.getElementById("app-header"),
  brandSub: document.getElementById("brand-sub"),
  btnLang: document.getElementById("btn-lang"),
  statusPill: document.getElementById("status-pill"),
  statusText: document.getElementById("status-text"),
  btnPause: document.getElementById("btn-pause"),
  lblPauseText: document.getElementById("lbl-pause-text"),
  btnResume: document.getElementById("btn-resume"),
  lblResumeText: document.getElementById("lbl-resume-text"),
  btnKill: document.getElementById("btn-kill"),
  lblKillText: document.getElementById("lbl-kill-text"),
  btnReleaseKill: document.getElementById("btn-release-kill"),
  lblReleaseText: document.getElementById("lbl-release-text"),
  quickstartCard: document.getElementById("quickstart-card"),
  lblQsTitle: document.getElementById("lbl-qs-title"),
  lblQsDesc: document.getElementById("lbl-qs-desc"),
  qsPromptBox: document.getElementById("qs-prompt-box"),
  btnCopyPrompt: document.getElementById("btn-copy-prompt"),
  btnDismissQs: document.getElementById("btn-dismiss-qs"),
  btnShowQs: document.getElementById("btn-show-qs"),
  approvalCard: document.getElementById("approval-card"),
  lblApprovalTitle: document.getElementById("lbl-approval-title"),
  lblApprovalBadge: document.getElementById("lbl-approval-badge"),
  approvalTool: document.getElementById("approval-tool"),
  approvalUrl: document.getElementById("approval-url"),
  btnApprove: document.getElementById("btn-approve"),
  btnDeny: document.getElementById("btn-deny"),
  ffPermCard: document.getElementById("ff-perm-card"),
  lblFfPermTitle: document.getElementById("lbl-ff-perm-title"),
  lblFfPermDesc: document.getElementById("lbl-ff-perm-desc"),
  btnFfGrant: document.getElementById("btn-ff-grant"),
  secConn: document.getElementById("sec-conn"),
  tokenSpotlight: document.getElementById("token-spotlight"),
  badgeTokenStep: document.getElementById("badge-token-step"),
  lblTokenHint: document.getElementById("lbl-token-hint"),
  lblPort: document.getElementById("lbl-port"),
  lblExtId: document.getElementById("lbl-ext-id"),
  lblToken: document.getElementById("lbl-token"),
  lblAutoconnect: document.getElementById("lbl-autoconnect"),
  inputPort: document.getElementById("input-port"),
  inputExtId: document.getElementById("input-ext-id"),
  btnCopyExtId: document.getElementById("btn-copy-ext-id"),
  inputToken: document.getElementById("input-token"),
  btnToggleToken: document.getElementById("btn-toggle-token"),
  chkAutoconnect: document.getElementById("chk-autoconnect"),
  connError: document.getElementById("conn-error"),
  btnConnect: document.getElementById("btn-connect"),
  btnDisconnect: document.getElementById("btn-disconnect"),
  secGuard: document.getElementById("sec-guard"),
  badgeGuard: document.getElementById("badge-guard"),
  lblMode: document.getElementById("lbl-mode"),
  lblTabGroup: document.getElementById("lbl-tabgroup"),
  lblMaxTabs: document.getElementById("lbl-max-tabs"),
  lblIdleClose: document.getElementById("lbl-idle-close"),
  lblTabCapHint: document.getElementById("lbl-tab-cap-hint"),
  selectMaxTabs: document.getElementById("select-max-tabs"),
  selectIdleClose: document.getElementById("select-idle-close"),
  btnCloseAiTabs: document.getElementById("btn-close-ai-tabs"),
  lblBgTabs: document.getElementById("lbl-bg-tabs"),
  chkBgTabs: document.getElementById("chk-bg-tabs"),
  lblHud: document.getElementById("lbl-hud"),
  lblHudStyle: document.getElementById("lbl-hud-style"),
  selectHudStyle: document.getElementById("select-hud-style"),
  lblCursorStyle: document.getElementById("lbl-cursor-style"),
  cursorPicker: document.getElementById("cursor-picker"),
  lblCurClassic: document.getElementById("lbl-cur-classic"),
  lblCurHalo: document.getElementById("lbl-cur-halo"),
  lblCurGhost: document.getElementById("lbl-cur-ghost"),
  lblCurReticle: document.getElementById("lbl-cur-reticle"),
  lblAccentColor: document.getElementById("lbl-accent-color"),
  lblAccentName: document.getElementById("lbl-accent-name"),
  colorPicker: document.getElementById("color-picker"),
  lblPaymentGuard: document.getElementById("lbl-payment-guard"),
  lblDenylist: document.getElementById("lbl-denylist"),
  selectDomainMode: document.getElementById("select-domain-mode"),
  selectMode: document.getElementById("select-mode"),
  chkTabGroup: document.getElementById("chk-tabgroup"),
  chkHud: document.getElementById("chk-hud"),
  chkPaymentGuard: document.getElementById("chk-payment-guard"),
  textareaDenylist: document.getElementById("textarea-denylist"),
  btnSavePolicy: document.getElementById("btn-save-policy"),
  policySaved: document.getElementById("policy-saved"),
  secAudit: document.getElementById("sec-audit"),
  lblAuditRetention: document.getElementById("lbl-audit-retention"),
  selectAuditRetention: document.getElementById("select-audit-retention"),
  btnExportLogs: document.getElementById("btn-export-logs"),
  btnClearLogs: document.getElementById("btn-clear-logs"),
  auditList: document.getElementById("audit-list"),
  footerText: document.getElementById("footer-text"),
};

const PALETTES = {
  violet:   { p1: "#8b5cf6", p2: "#34d399", ring: "#8b5cf6", text: "#ffffff" },
  blue:     { p1: "#3b82f6", p2: "#60a5fa", ring: "#3b82f6", text: "#ffffff" },
  teal:     { p1: "#14b8a6", p2: "#2dd4bf", ring: "#14b8a6", text: "#042522" },
  green:    { p1: "#22c55e", p2: "#86efac", ring: "#22c55e", text: "#052e16" },
  orange:   { p1: "#f97316", p2: "#fb923c", ring: "#f97316", text: "#2a1203" },
  red:      { p1: "#ef4444", p2: "#fb7185", ring: "#ef4444", text: "#ffffff" },
  pink:       { p1: "#ec4899", p2: "#f472b6", ring: "#ec4899", text: "#ffffff" },
  graphite:   { p1: "#27272a", p2: "#a1a1aa", ring: "#cbd5e1", text: "#ffffff" },
  gx_crimson: { p1: "#fa1e4e", p2: "#ff5c8a", ring: "#fa1e4e", text: "#ffffff" },
  gx_vapor:   { p1: "#a855f7", p2: "#ff2e97", ring: "#c084fc", text: "#ffffff" },
  gx_subzero: { p1: "#00f0ff", p2: "#38bdf8", ring: "#00f0ff", text: "#031d26" },
  gx_acid:    { p1: "#b8ff00", p2: "#34d399", ring: "#b8ff00", text: "#142100" },
};

let currentApprovalId = null;
let latestLogs = [];
let latestStatePayload = null;
let initializedForm = false;
let hydratedToken = false;
let wasConnected = false;
let dismissedQuickstart = false;
let activeCursorStyle = "classic";
let activeAccentColor = "violet";
const LANG_ORDER = ["ru", "en", "zh"];

function applyAccentTheme(colorId) {
  const id = Object.prototype.hasOwnProperty.call(PALETTES, colorId) ? colorId : "violet";
  activeAccentColor = id;
  const p = PALETTES[id];
  const rootStyle = document.documentElement.style;
  rootStyle.setProperty("--accent", p.p1);
  rootStyle.setProperty("--accent-2", p.p2);
  rootStyle.setProperty("--ring-accent", p.ring);
  rootStyle.setProperty("--accent-text", p.text);
  if (els.lblAccentName) {
    els.lblAccentName.textContent = t(`col_${id}`);
  }
  if (els.colorPicker) {
    for (const btn of els.colorPicker.querySelectorAll(".color-swatch")) {
      const on = btn.dataset.color === id;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", String(on));
      const label = t(`col_${btn.dataset.color}`);
      btn.title = label;
      btn.setAttribute("aria-label", label);
    }
  }
}

function applyCursorSelection(cursorId) {
  const id = ["classic", "halo", "ghost", "reticle"].includes(cursorId) ? cursorId : "classic";
  activeCursorStyle = id;
  if (els.cursorPicker) {
    for (const btn of els.cursorPicker.querySelectorAll(".cursor-opt")) {
      const on = btn.dataset.cursor === id;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", String(on));
    }
  }
}

function detectDefaultLang() {
  const nav = (navigator.language || "").toLowerCase();
  if (nav.startsWith("zh")) return "zh";
  if (nav.startsWith("en")) return "en";
  return "ru";
}

let activeLang = detectDefaultLang();

function t(key) {
  return (I18N[activeLang] || I18N.ru)[key] || key;
}

function renderTokenHint() {
  els.lblTokenHint.textContent = "";
  const prefix = document.createTextNode(t("tokenHintPrefix"));
  const code = document.createElement("code");
  code.textContent = "--print-token";
  const suffix = document.createTextNode(t("tokenHintSuffix"));
  els.lblTokenHint.append(prefix, code, suffix);
}

let lastAiTabCount = 0;

function updateTabCapHint() {
  const cap = Number(els.selectMaxTabs.value);
  els.lblTabCapHint.textContent = cap === 0 ? t("tabCapHintUnlimited") : t("tabCapHint");
}

function updateDomainPlaceholder() {
  els.textareaDenylist.placeholder =
    els.selectDomainMode.value === "allowlist" ? t("domainPlaceholderAllow") : t("domainPlaceholderDeny");
}

function updateCloseAiTabsButton(count = lastAiTabCount) {
  lastAiTabCount = Math.max(0, Number(count) || 0);
  els.btnCloseAiTabs.textContent = `${t("closeAiTabs")} (${lastAiTabCount})`;
  els.btnCloseAiTabs.disabled = lastAiTabCount === 0;
}

function flashPolicySaved(msg) {
  els.policySaved.textContent = msg || t("saved");
  setTimeout(() => {
    if (els.policySaved.textContent === (msg || t("saved"))) {
      els.policySaved.textContent = "";
    }
  }, 1800);
}

function updateModeDescription() {
  els.modeDescription.textContent = t(els.selectMode.value);
}

function applyLanguage() {
  document.documentElement.lang = activeLang === "zh" ? "zh-CN" : activeLang;
  els.detailsLabel.textContent = t("details");
  els.auditNote.textContent = t("auditNote");
  els.btnDismissQs.title = t("dismiss");
  els.btnDismissQs.setAttribute("aria-label", t("dismiss"));
  updateModeDescription();
  els.brandSub.textContent = t("sub");
  els.btnLang.title = t("langBtn");
  els.btnLang.setAttribute("aria-label", t("langBtn"));
  els.lblPauseText.textContent = t("pauseBtn");
  els.lblResumeText.textContent = t("resumeBtn");
  els.lblKillText.textContent = t("kill");
  els.lblReleaseText.textContent = t("releaseKill");
  els.lblQsTitle.textContent = t("qsTitle");
  els.lblQsDesc.textContent = t("qsDesc");
  els.qsPromptBox.textContent = t("qsPrompt");
  els.btnCopyPrompt.textContent = t("qsCopy");
  els.btnShowQs.textContent = t("qsShowAgain");
  els.lblApprovalTitle.textContent = t("approvalTitle");
  els.lblApprovalBadge.textContent = t("approvalBadge");
  els.btnApprove.textContent = t("approve");
  els.btnDeny.textContent = t("deny");
  els.lblFfPermTitle.textContent = t("ffPermTitle");
  els.lblFfPermDesc.textContent = t("ffPermDesc");
  els.btnFfGrant.textContent = t("ffPermBtn");
  els.secConn.textContent = t("secConn");
  els.lblPort.textContent = t("port");
  els.lblExtId.textContent = t("extId");
  els.btnCopyExtId.textContent = t("copy");
  els.lblToken.textContent = t("token");
  renderTokenHint();
  els.inputToken.placeholder = t("tokenPlaceholder");
  els.btnToggleToken.textContent = els.inputToken.type === "password" ? t("show") : t("hide");
  els.lblAutoconnect.textContent = t("autoConnect");
  els.btnConnect.textContent = t("connect");
  els.btnDisconnect.textContent = t("disconnect");
  els.secGuard.textContent = t("secGuard");
  els.badgeGuard.textContent = t("guardBadge");
  els.lblMode.textContent = t("mode");
  els.selectMode.options[0].textContent = t("modeFull");
  els.selectMode.options[1].textContent = t("modeConfirm");
  els.selectMode.options[2].textContent = t("modeReadonly");
  els.lblTabGroup.textContent = t("tabGroup");
  els.lblMaxTabs.textContent = t("maxTabs");
  els.selectMaxTabs.options[0].textContent = t("maxTabs1");
  els.selectMaxTabs.options[1].textContent = t("maxTabs2");
  els.selectMaxTabs.options[2].textContent = t("maxTabs3");
  els.selectMaxTabs.options[3].textContent = t("maxTabs5");
  els.selectMaxTabs.options[4].textContent = t("maxTabsUnlimited");
  els.lblIdleClose.textContent = t("idleClose");
  els.selectIdleClose.options[0].textContent = t("idleOff");
  els.selectIdleClose.options[1].textContent = t("idle5m");
  els.selectIdleClose.options[2].textContent = t("idle15m");
  els.selectIdleClose.options[3].textContent = t("idle30m");
  updateTabCapHint();
  updateCloseAiTabsButton(lastAiTabCount);
  els.lblBgTabs.textContent = t("bgTabs");
  els.lblHud.textContent = t("hud");
  els.lblHudStyle.textContent = t("hudStyle");
  els.selectHudStyle.options[0].textContent = t("hudNotch");
  els.selectHudStyle.options[1].textContent = t("hudInstrument");
  els.selectHudStyle.options[2].textContent = t("hudCorner");
  els.lblCursorStyle.textContent = t("cursorStyle");
  els.lblCurClassic.textContent = t("curClassic");
  els.lblCurHalo.textContent = t("curHalo");
  els.lblCurGhost.textContent = t("curGhost");
  els.lblCurReticle.textContent = t("curReticle");
  els.lblAccentColor.textContent = t("accentColor");
  applyAccentTheme(activeAccentColor);
  els.lblPaymentGuard.textContent = t("paymentGuard");
  els.lblDenylist.textContent = t("denylist");
  els.selectDomainMode.options[0].textContent = t("domainModeDeny");
  els.selectDomainMode.options[1].textContent = t("domainModeAllow");
  updateDomainPlaceholder();
  els.btnSavePolicy.textContent = t("savePolicy");
  els.secAudit.textContent = t("secAudit");
  els.lblAuditRetention.textContent = t("auditRetention");
  els.selectAuditRetention.setAttribute("aria-label", t("auditRetention"));
  els.selectAuditRetention.options[0].textContent = t("ret1h");
  els.selectAuditRetention.options[1].textContent = t("ret8h");
  els.selectAuditRetention.options[2].textContent = t("ret1d");
  els.selectAuditRetention.options[3].textContent = t("ret7d");
  els.selectAuditRetention.options[4].textContent = t("ret30d");
  els.selectAuditRetention.options[5].textContent = t("retManual");
  els.btnExportLogs.textContent = t("exportLogs");
  els.btnClearLogs.textContent = t("clearLogs");
  els.footerText.textContent = t("footer");
}

async function sendBg(message) {
  return await chrome.runtime.sendMessage(message);
}

function showError(msg) {
  if (!msg) {
    els.connError.textContent = "";
    els.connError.classList.add("hidden");
    return;
  }
  els.connError.textContent = String(msg);
  els.connError.classList.remove("hidden");
}

function updateTokenSpotlight(connected) {
  els.tokenSpotlight.classList.remove("token-spotlight--attention", "token-spotlight--verified");
  els.badgeTokenStep.classList.remove("is-done");
  if (connected) {
    els.tokenSpotlight.classList.add("token-spotlight--verified");
    els.badgeTokenStep.classList.add("is-done");
    els.badgeTokenStep.textContent = t("tokenStepDone");
  } else {
    els.tokenSpotlight.classList.add("token-spotlight--attention");
    els.badgeTokenStep.textContent = t("tokenStepPending");
  }
}

function renderAuditLogs(logs = []) {
  latestLogs = logs;
  els.auditList.textContent = "";
  if (logs.length === 0) {
    const empty = document.createElement("li");
    empty.className = "audit-item muted";
    empty.textContent = t("emptyLogs");
    els.auditList.appendChild(empty);
    return;
  }

  for (const item of logs) {
    const li = document.createElement("li");
    li.className = `audit-item ${item.ok ? "is-ok" : "is-err"}`;

    const top = document.createElement("div");
    top.className = "audit-top";

    const left = document.createElement("span");
    left.className = item.ok ? "audit-ok" : "audit-err";
    left.textContent = `${item.ok ? "OK" : "ERR"} · ${item.tool}`;

    const right = document.createElement("span");
    right.className = "muted";
    const timeStr = item.time ? new Date(item.time).toLocaleTimeString() : "";
    right.textContent = item.durationMs != null ? `${timeStr} (${item.durationMs}ms)` : timeStr;

    top.append(left, right);
    li.appendChild(top);

    const detail = document.createElement("div");
    detail.className = "audit-detail";
    if (item.error) {
      detail.textContent = item.error;
    } else if (item.url) {
      detail.textContent = `${item.url} ${JSON.stringify(item.args || {})}`;
    } else {
      detail.textContent = JSON.stringify(item.args || {});
    }
    li.appendChild(detail);

    els.auditList.appendChild(li);
  }
}

function renderState(payload) {
  latestStatePayload = payload;
  const { settings, runtimeState, auditLogs, extensionId } = payload;

  if (extensionId) {
    els.inputExtId.value = extensionId;
  }

  if (settings && settings.dismissedQuickstart !== undefined) {
    dismissedQuickstart = Boolean(settings.dismissedQuickstart);
  }
  if (settings && settings.autoConnect !== undefined) {
    els.chkAutoconnect.checked = settings.autoConnect !== false;
  }

  if (!hydratedToken && settings && typeof settings.token === "string") {
    hydratedToken = true;
    els.inputToken.value = settings.token;
  }

  if (!initializedForm && settings) {
    initializedForm = true;
    if (settings.uiLang === "ru" || settings.uiLang === "zh" || settings.uiLang === "en") {
      activeLang = settings.uiLang;
    }
    applyLanguage();
    els.inputPort.value = String(settings.port || 18765);
    els.chkAutoconnect.checked = settings.autoConnect !== false;
    els.selectMode.value = settings.permissionMode || "full";
    updateModeDescription();
    els.chkTabGroup.checked = settings.autoTabGroup !== false;
    els.selectMaxTabs.value = String(settings.maxAiTabs ?? 3);
    els.selectIdleClose.value = String(settings.idleCloseMinutes ?? 0);
    updateTabCapHint();
    els.chkBgTabs.checked = Boolean(settings.backgroundTabs);
    els.chkHud.checked = settings.showHud !== false;
    els.selectHudStyle.value =
      settings.hudStyle === "instrument" || settings.hudStyle === "corner"
        ? settings.hudStyle
        : "notch";
    applyCursorSelection(settings.cursorStyle || "classic");
    applyAccentTheme(settings.accentColor || "violet");
    els.chkPaymentGuard.checked = settings.protectPaymentPages !== false;
    els.selectDomainMode.value = settings.domainPolicyMode === "allowlist" ? "allowlist" : "denylist";
    updateDomainPlaceholder();
    els.selectAuditRetention.value = String(settings.auditRetentionHours ?? 168);
    els.textareaDenylist.value = Array.isArray(settings.denylist) ? settings.denylist.join("\n") : "";
  }

  const rs = runtimeState || {};
  updateCloseAiTabsButton(rs.aiTabCount ?? 0);
  const isNowConnected = Boolean(rs.connected && !rs.killSwitchActive);

  els.statusPill.classList.remove("status-online", "status-paused", "status-connecting", "status-offline", "status-stopped");
  els.header.classList.toggle("is-connected", isNowConnected);

  if (isNowConnected && !wasConnected) {
    els.header.classList.remove("just-connected");
    void els.header.offsetWidth;
    els.header.classList.add("just-connected");
  }
  wasConnected = isNowConnected;

  if (rs.killSwitchActive) {
    els.statusPill.classList.add("status-stopped");
    els.statusText.textContent = t("statusStopped");
    els.btnPause.classList.add("hidden");
    els.btnResume.classList.add("hidden");
    els.btnKill.classList.add("hidden");
    els.btnReleaseKill.classList.remove("hidden");
  } else if (rs.connected && rs.paused) {
    els.statusPill.classList.add("status-paused");
    els.statusText.textContent = t("statusPaused");
    els.btnPause.classList.add("hidden");
    els.btnResume.classList.remove("hidden");
    els.btnKill.classList.remove("hidden");
    els.btnReleaseKill.classList.add("hidden");
  } else if (rs.connected) {
    els.statusPill.classList.add("status-online");
    els.statusText.textContent = t("statusOnline");
    els.btnPause.classList.remove("hidden");
    els.btnResume.classList.add("hidden");
    els.btnKill.classList.remove("hidden");
    els.btnReleaseKill.classList.add("hidden");
  } else if (rs.connecting) {
    els.statusPill.classList.add("status-connecting");
    els.statusText.textContent = t("statusConnecting");
    els.btnPause.classList.add("hidden");
    els.btnResume.classList.add("hidden");
    els.btnKill.classList.remove("hidden");
    els.btnReleaseKill.classList.add("hidden");
  } else {
    els.statusPill.classList.add("status-offline");
    els.statusText.textContent = t("statusOffline");
    els.btnPause.classList.add("hidden");
    els.btnResume.classList.add("hidden");
    els.btnKill.classList.remove("hidden");
    els.btnReleaseKill.classList.add("hidden");
  }

  updateTokenSpotlight(isNowConnected);

  if (isNowConnected) {
    els.btnConnect.classList.add("hidden");
    els.btnDisconnect.classList.remove("hidden");
    els.quickstartCard.classList.toggle("hidden", dismissedQuickstart);
    els.btnShowQs.classList.toggle("hidden", !dismissedQuickstart);
  } else {
    els.btnConnect.classList.remove("hidden");
    els.btnDisconnect.classList.add("hidden");
    els.quickstartCard.classList.add("hidden");
    els.btnShowQs.classList.add("hidden");
  }

  showError(rs.lastError || "");

  if (rs.pendingApproval) {
    currentApprovalId = rs.pendingApproval.id;
    els.approvalTool.textContent = rs.pendingApproval.summary || rs.pendingApproval.tool;
    els.approvalUrl.textContent = rs.pendingApproval.tabUrl || "";
    els.approvalCard.classList.remove("hidden");
  } else {
    currentApprovalId = null;
    els.approvalCard.classList.add("hidden");
  }

  renderAuditLogs(auditLogs || []);
}

els.selectMode.addEventListener("change", updateModeDescription);

els.selectMaxTabs.addEventListener("change", async () => {
  updateTabCapHint();
  const res = await sendBg({
    type: "SAVE_SETTINGS",
    payload: { maxAiTabs: Number(els.selectMaxTabs.value) },
  });
  if (res?.ok) flashPolicySaved(t("prefSaved"));
});

els.selectIdleClose.addEventListener("change", async () => {
  const res = await sendBg({
    type: "SAVE_SETTINGS",
    payload: { idleCloseMinutes: Number(els.selectIdleClose.value) },
  });
  if (res?.ok) flashPolicySaved(t("prefSaved"));
});

els.chkBgTabs.addEventListener("change", async () => {
  const res = await sendBg({
    type: "SAVE_SETTINGS",
    payload: { backgroundTabs: els.chkBgTabs.checked },
  });
  if (res?.ok) flashPolicySaved(t("prefSaved"));
});

els.selectHudStyle.addEventListener("change", async () => {
  const res = await sendBg({
    type: "SAVE_SETTINGS",
    payload: { hudStyle: els.selectHudStyle.value },
  });
  if (res?.ok) flashPolicySaved(t("prefSaved"));
});

els.cursorPicker.addEventListener("click", async (ev) => {
  const btn = ev.target.closest(".cursor-opt");
  if (!btn?.dataset?.cursor) return;
  applyCursorSelection(btn.dataset.cursor);
  const res = await sendBg({
    type: "SAVE_SETTINGS",
    payload: { cursorStyle: activeCursorStyle },
  });
  if (res?.ok) flashPolicySaved(t("prefSaved"));
});

els.colorPicker.addEventListener("click", async (ev) => {
  const btn = ev.target.closest(".color-swatch");
  if (!btn?.dataset?.color) return;
  applyAccentTheme(btn.dataset.color);
  const res = await sendBg({
    type: "SAVE_SETTINGS",
    payload: { accentColor: activeAccentColor },
  });
  if (res?.ok) flashPolicySaved(t("prefSaved"));
});

els.selectDomainMode.addEventListener("change", () => {
  updateDomainPlaceholder();
});

els.btnCloseAiTabs.addEventListener("click", async () => {
  const res = await sendBg({ type: "CLOSE_AI_TABS" });
  if (res?.ok) {
    updateCloseAiTabsButton(0);
    if (res.closedCount > 0) {
      flashPolicySaved(`${t("closedAiTabs")} (${res.closedCount})`);
    }
  }
});

els.selectAuditRetention.addEventListener("change", async () => {
  const hours = Number(els.selectAuditRetention.value);
  const res = await sendBg({
    type: "SAVE_SETTINGS",
    payload: { auditRetentionHours: hours },
  });
  if (res?.ok) {
    els.auditNote.textContent = t("auditRetentionSaved");
    setTimeout(() => {
      els.auditNote.textContent = t("auditNote");
    }, 2000);
  }
});

els.btnLang.addEventListener("click", async () => {
  const idx = LANG_ORDER.indexOf(activeLang);
  activeLang = LANG_ORDER[(idx + 1) % LANG_ORDER.length];
  applyLanguage();
  await sendBg({ type: "SAVE_SETTINGS", payload: { uiLang: activeLang } });
  if (latestStatePayload) renderState(latestStatePayload);
});

els.btnToggleToken.addEventListener("click", () => {
  const isPwd = els.inputToken.type === "password";
  els.inputToken.type = isPwd ? "text" : "password";
  els.btnToggleToken.textContent = isPwd ? t("hide") : t("show");
});

els.btnCopyExtId.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(els.inputExtId.value);
    els.btnCopyExtId.textContent = t("copied");
    setTimeout(() => {
      els.btnCopyExtId.textContent = t("copy");
    }, 1500);
  } catch {}
});

els.btnCopyPrompt.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(t("qsPrompt"));
    els.btnCopyPrompt.textContent = t("qsCopied");
    setTimeout(() => {
      els.btnCopyPrompt.textContent = t("qsCopy");
    }, 2200);
  } catch {}
});

els.btnDismissQs.addEventListener("click", async () => {
  dismissedQuickstart = true;
  els.quickstartCard.classList.add("hidden");
  els.btnShowQs.classList.remove("hidden");
  await sendBg({ type: "SAVE_SETTINGS", payload: { dismissedQuickstart: true } });
});

els.btnShowQs.addEventListener("click", async () => {
  dismissedQuickstart = false;
  els.quickstartCard.classList.remove("hidden");
  els.btnShowQs.classList.add("hidden");
  await sendBg({ type: "SAVE_SETTINGS", payload: { dismissedQuickstart: false } });
});

els.btnConnect.addEventListener("click", async () => {
  showError("");
  const port = Number(els.inputPort.value) || 18765;
  const token = els.inputToken.value.trim();
  const autoConnect = els.chkAutoconnect.checked;
  const res = await sendBg({
    type: "CONNECT",
    payload: { port, token, autoConnect },
  });
  if (!res?.ok && res?.error) {
    showError(res.error);
  }
});

els.btnDisconnect.addEventListener("click", async () => {
  await sendBg({ type: "DISCONNECT" });
});

els.chkAutoconnect.addEventListener("change", async () => {
  await sendBg({
    type: "SAVE_SETTINGS",
    payload: { autoConnect: els.chkAutoconnect.checked },
  });
});

els.btnPause.addEventListener("click", async () => {
  await sendBg({ type: "PAUSE_AI" });
});

els.btnResume.addEventListener("click", async () => {
  await sendBg({ type: "RESUME_AI" });
});

els.btnKill.addEventListener("click", async () => {
  await sendBg({ type: "KILL_SWITCH" });
});

els.btnReleaseKill.addEventListener("click", async () => {
  await sendBg({ type: "RELEASE_KILL_SWITCH" });
});

els.btnApprove.addEventListener("click", async () => {
  if (!currentApprovalId) return;
  await sendBg({ type: "RESOLVE_APPROVAL", approvalId: currentApprovalId, approved: true });
});

els.btnDeny.addEventListener("click", async () => {
  if (!currentApprovalId) return;
  await sendBg({ type: "RESOLVE_APPROVAL", approvalId: currentApprovalId, approved: false });
});

async function checkFirefoxHostPermissions() {
  if (!els.ffPermCard) return;
  if (location.protocol !== "moz-extension:" || !chrome.permissions?.contains) {
    els.ffPermCard.classList.add("hidden");
    return;
  }
  try {
    const granted = await chrome.permissions.contains({ origins: ["<all_urls>"] });
    els.ffPermCard.classList.toggle("hidden", Boolean(granted));
  } catch {
    els.ffPermCard.classList.add("hidden");
  }
}

els.btnFfGrant?.addEventListener("click", async () => {
  if (!chrome.permissions?.request) return;
  try {
    const granted = await chrome.permissions.request({ origins: ["<all_urls>"] });
    if (granted) {
      els.ffPermCard.classList.add("hidden");
      flashPolicySaved(t("ffPermGranted"));
    }
  } catch {}
});

els.btnSavePolicy.addEventListener("click", async () => {
  const denylist = els.textareaDenylist.value
    .split(/\r?\n/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const res = await sendBg({
    type: "SAVE_SETTINGS",
    payload: {
      permissionMode: els.selectMode.value,
      autoTabGroup: els.chkTabGroup.checked,
      maxAiTabs: Number(els.selectMaxTabs.value),
      idleCloseMinutes: Number(els.selectIdleClose.value),
      backgroundTabs: els.chkBgTabs.checked,
      showHud: els.chkHud.checked,
      hudStyle: els.selectHudStyle.value,
      cursorStyle: activeCursorStyle,
      accentColor: activeAccentColor,
      protectPaymentPages: els.chkPaymentGuard.checked,
      domainPolicyMode: els.selectDomainMode.value,
      denylist,
      autoConnect: els.chkAutoconnect.checked,
    },
  });
  if (res?.ok) {
    flashPolicySaved();
  }
});

els.btnClearLogs.addEventListener("click", async () => {
  await sendBg({ type: "CLEAR_LOGS" });
});

els.btnExportLogs.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(latestLogs, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `antigravity-chrome-audit-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === "STATE_UPDATE") {
    renderState(message);
  }
});

applyLanguage();
void checkFirefoxHostPermissions();
const initial = await sendBg({ type: "GET_STATE" });
if (initial?.ok) {
  renderState(initial);
}
