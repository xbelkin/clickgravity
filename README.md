<div align="center">

<p>
  <img src="docs/assets/banner.svg" alt="Antigravity-Chrome — 反重力 Net.Coffee 优化版" width="100%" />
</p>

<h3>Antigravity 轻量化 Chrome 自动化插件 · 零依赖、高安全、超低 Token 优化方案</h3>

<p>
  <a href="https://github.com/AIFansX/Antigravity-Chrome/actions/workflows/ci.yml"><img src="https://github.com/AIFansX/Antigravity-Chrome/actions/workflows/ci.yml/badge.svg" alt="Security & Protocol CI" /></a>
  <img src="https://img.shields.io/badge/Lightweight-0%20Deps%20%C2%B7%20%3C1MB-10b981?style=flat-square" alt="Lightweight Zero Dependencies <1MB" />
  <img src="https://img.shields.io/badge/Chrome-MV3%20%C2%B7%20Zero%20Debugger-38bdf8?style=flat-square&logo=googlechrome&logoColor=white" alt="Manifest V3 Zero Debugger" />
  <img src="https://img.shields.io/badge/Node.js-%E2%89%A520-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js >= 20" />
  <img src="https://img.shields.io/badge/Antigravity-Net.Coffee%20Edition-8b5cf6?style=flat-square" alt="Antigravity Net.Coffee Edition" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-f59e0b?style=flat-square" alt="MIT License" /></a>
</p>

<p>
  <strong>简体中文</strong> · <a href="docs/README_EN.md">English</a>
</p>

<p>
  <a href="#-项目简介">项目简介</a> ·
  <a href="#-极简安装教程">安装教程</a> ·
  <a href="#-核心痛点与精准定位">痛点</a> ·
  <a href="#-省-token-引擎把多步操作压进一轮对话">省 Token</a> ·
  <a href="#-代码安全性为什么禁得起逐行审计">代码安全</a> ·
  <a href="#-项目稳定性设计告别掉线与失控">工程稳定</a> ·
  <a href="#-全部-22-个结构化-mcp-工具">22 个工具</a> ·
  <a href="#-contributors--致谢">Contributors</a>
</p>

<sub>独立开源社区项目，与 Google LLC 无官方隶属关系 · 全仓库零外部依赖</sub>

</div>

---

## ✨ 项目简介

一款 **<1MB、零外部依赖、免 `npm install`、不拉起独立重型浏览器进程** 的轻量化 Chrome 自动化 MCP 扩展——让 **Antigravity（反重力）**、**Gemini**、**Codex**、**Claude Desktop**、**Cursor** 安全直连你电脑上**已经登录好的主力 Google Chrome**，告别在空白沙盒浏览器里反复输密码、掏手机扫码或切代理。

- **省 Token 批处理与紧凑快照**：把「打开网页 → 填表 → 点击 → 等待 → 读正文」合并为 **1 轮** `browser_run_workflow` 执行（可选 `closeTabOnDone: true` 用完即关），配合局部作用域紧凑快照（`compact: true`）与多页静默并发阅读（`browser_batch_read`），大幅削减上下文冗余。
- **AI 标签防泛滥 & 后台不打扰**：受控标签自动归入紫色 **`Antigravity` 专属标签组**，默认限制 **最多 3 个 AI 标签**（可配 `1/2/3/5/不限制`，超出自动关闭最早 AI 标签，绝不误关你的原生标签）；支持 **侧边栏一键清空**、**空闲自动关闭（5/15/30 分钟）** 与 **后台打开不抢当前焦点**。
- **不申请 `debugger` 权限，一眼可见随时刹停**：纯 Manifest V3 `scripting` + `tabGroups`，无黄色调试条；网页亮起光晕边框与顶部 **`Esc`** 停止横幅，内置 **网银/收银台护栏**、**域名黑/白名单双模式**，密码框永不回显且审计日志支持自动清理（1h / 8h / 1d / 7d / 30d）。

<p align="center">
  <img src="docs/assets/sidepanel-preview.svg" alt="Antigravity-Chrome 紫色专属标签组、AI 标签上限、后台不抢焦点与侧边栏控制台预览" width="100%" />
</p>
<p align="center"><sub>可视化控制台预览：紫色 Antigravity 标签组 · 窗口光晕边框与 Esc 急停横幅 · AI 标签上限 / 空闲清理 / 一键关闭 · 后台不抢焦点 · 黑白名单与支付护栏</sub></p>

---

## 🚀 极简安装教程

> **环境要求**：Google Chrome（或 Edge / Brave） + Node.js ≥ 20（零依赖，无需 `npm install`）。

### 🌟 推荐方式：发一句话，让反重力（Antigravity）自己帮你装好

- **反重力自动代劳**：下载源码到固定目录、检查 Node.js、生成本机配对密钥、自动配置 `mcp_config.json`（不用自己敲命令、也不用改 JSON）。
- **你只需在 Chrome 点几下**：加载插件文件夹并粘贴密钥（Chrome 安全机制禁止外部程序静默安装插件）。

#### 第 1 步：把下面这段话直接复制发给反重力（Antigravity）

```text
请按 https://github.com/AIFansX/Antigravity-Chrome/blob/main/AI_SETUP.md 的步骤帮我自动安装并配置 Antigravity-Chrome（包含可选的省 Token 技能 skill/SKILL.md），最后把 extension 文件夹的完整路径和 Pairing Token 发给我。
```

#### 第 2 步：在 Chrome 里加载插件并连接（30 秒搞定）

1. 打开 Chrome，地址栏输入 **`chrome://extensions/`** 并回车，打开右上角 **开发者模式**；
2. 点击左上角 **加载未打包的扩展程序**，打开 `Antigravity-Chrome` 目录，**单击选中里面的 `extension` 文件夹** → 点击确认（注意不要选外层总目录）：

   <p align="center">
     <img src="docs/assets/select-extension-windows.svg" alt="Windows 选择 extension 文件夹示意图" width="100%" />
   </p>
   <p align="center">
     <img src="docs/assets/select-extension-macos.svg" alt="macOS 选择 extension 文件夹示意图" width="100%" />
   </p>

3. 点击 Chrome 右上角拼图图标，把 **Antigravity-Chrome · 反重力 Net.Coffee 优化版** 固定（Pin）到工具栏，点击它打开右侧边栏；
4. 在反重力里刷新 MCP（或重启一下反重力客户端）；
5. 把反重力给你的 **Pairing Token** 粘贴到 Chrome 侧边栏 → 点击 **连接本机 MCP** → 顶部亮起绿色 **「已连接」** 即可开始使用！

> 🔒 **可选加固**：如果想锁定只允许你这一个插件连接，点侧边栏里的 **复制** 拿到 32 位扩展 ID，直接发给反重力说：**「帮我把这个扩展 ID 写进 `antigravity-chrome` 的 `CHROME_MCP_EXTENSION_ID` 环境变量里」**即可（扩展 ID 只是门牌号，真正需要保密的是 Pairing Token）。

<details>
<summary><b>🛠️ 展开查看：全手动安装教程 / 接入 Codex CLI、Claude Desktop、Cursor</b></summary>

#### 1. 下载项目文件（任选其一）
- **直接下载压缩包（无需 Git）**：点击 **[下载 Antigravity-Chrome.zip](https://github.com/AIFansX/Antigravity-Chrome/archive/refs/heads/main.zip)**（或点页面右上角绿色 **`<> Code` → `Download ZIP`**），解压到长期不会移动/删除的目录（如 `D:\Antigravity-Chrome` 或 `~/Antigravity-Chrome`；若文件夹名为 `Antigravity-Chrome-main` 可顺手重命名）。
- **Git 克隆**：
  ```bash
  git clone https://github.com/AIFansX/Antigravity-Chrome.git
  cd Antigravity-Chrome
  ```

#### 2. 在 Chrome 中加载拓展
打开 `chrome://extensions/` → 开启 **开发者模式** → 点击 **加载未打包的扩展程序** → 选择项目内的 **`extension`** 文件夹 → 固定到工具栏并打开侧边栏，可点击 **复制** 获取 32 位 **扩展 ID**。

#### 3. 生成本机配对密钥（Pairing Token）
在解压后的 `Antigravity-Chrome` 文件夹中打开终端（Windows 可在文件夹顶部地址栏输入 `cmd` 回车；macOS 右键文件夹选「新建位于文件夹位置的终端窗口」），运行：
```bash
node server/index.mjs --print-token
```
复制打印出的 64 位随机字符保存好（以 `0600` 权限保存在 `~/.antigravity-chrome/pairing-token`，随时可用 `node server/index.mjs --rotate-token` 换新）。

#### 4. 写入 MCP 客户端配置

- **Antigravity（`~/.gemini/config/mcp_config.json`） / Claude Desktop / Cursor（`~/.cursor/mcp.json`）**：
  ```json
  {
    "mcpServers": {
      "antigravity-chrome": {
        "command": "node",
        "args": ["D:/Antigravity-Chrome/server/index.mjs"],
        "env": {
          "CHROME_MCP_PORT": "18765",
          "CHROME_MCP_EXTENSION_ID": "<可选但推荐：填入32位扩展ID>"
        }
      }
    }
  }
  ```
  > 💡 Windows 路径在 JSON 中请使用正斜杠 `/`；若在 `env` 中额外传入 `"CHROME_MCP_TOKEN": "<至少16位随机密钥>"`，服务端纯内存运行，不读写磁盘密钥文件。

- **Codex CLI（`~/.codex/config.toml`）**：
  ```toml
  [mcp_servers.antigravity-chrome]
  command = "node"
  args = ["/path/to/Antigravity-Chrome/server/index.mjs"]

  [mcp_servers.antigravity-chrome.env]
  CHROME_MCP_PORT = "18765"
  CHROME_MCP_EXTENSION_ID = "<可选但推荐：填入32位扩展ID>"
  ```

#### 5. 侧边栏配对
刷新或重启你的 MCP 客户端 → 打开 Chrome 侧边栏（右上角可切换 **中文 / EN**）→ 粘贴 **Pairing Token** → 点击 **连接本机 MCP**，绿灯 **「已连接」** 即可使用。

</details>

---

## 🎯 核心痛点与精准定位

- **实际情况**：Antigravity 客户端本身自带独立隔离的内置浏览器，适合无状态的网页搜索与测试；Google 官方也提供了面向前端调试的 **Chrome DevTools MCP**（基于 CDP 协议）。但当你想让 AI **日常长期挂载在主力 Google Chrome**（里面保存着企业 SSO、内网后台、云控制台、网银与常用 SaaS 登录态）上干活时，直接放开全权 CDP（含 `evaluate_script` 任意 JS、完整网络抓包/Cookie 读取，且缺少支付护栏、域名黑白名单与多步批处理省 Token）仍然让人不放心。
- **行业痛点**：第三方实机控制方案则往往走向另一个极端——要么手动开裸奔的 `--remote-debugging-port`，要么捆绑全盘读写、无限制 Shell、无签名静默热更新与公网穿透，给主力机埋下巨大风险。
- **我们的精准定位**：**Antigravity-Chrome（反重力 Net.Coffee 优化版）** 专注做 **「日常主力 Chrome 的安全护栏 + 超低 Token 自动化」**——与官方 Chrome DevTools MCP **定位互补**：零 CDP / 零 `eval` / 零外部依赖，把可控的安全边界、省 Token 工作流与标签防泛滥机制做到开箱即用。

| 对比维度 | 内置隔离浏览器 | 官方 Chrome DevTools MCP | **Antigravity-Chrome** |
| :--- | :---: | :---: | :---: |
| **核心定位** | 无状态沙盒搜索/测试 | 前端深度调试（Network / LCP / Heap） | **主力 Chrome 日常安全自动化** |
| **复用主力 Chrome 登录态** | ✕ 独立沙箱 | △ 需开远程调试 / `--autoConnect` | **✓ 纯 MV3 扩展直连，免开调试口** |
| **权限与代码安全边界** | ✓ 隔离 | ✕ 全权 CDP（含 `evaluate_script` 任意 JS） | **✓ 零 `debugger` / 零 `eval` / 零外部依赖** |
| **主力机防护护栏** | 基础 | ✕ 无支付拦截、无黑白名单、无操作审批 | **✓ 支付护栏 + 域名黑/白名单 + 操作审批 + 脱敏日志** |
| **多步操作省 Token** | ✕ 逐步多轮 | ✕ 原子单步调用为主 | **✓ 单轮 15 步工作流 + 紧凑快照 + 并发静默读页** |
| **标签防泛滥与日常打扰** | 一般 | ✕ 无标签上限与自动回收 | **✓ 紫色标签组 + 3 标签上限 + 空闲清理 + 后台不抢焦点** |
| **人工即时止损** | 一般 | △ 需在调试端中断 | **✓ 网页内 `Esc` 一键急停 + 侧边栏红色总闸** |

> 💡 **选型建议（两者互补）**：如果你需要 **抓包看 Network 请求、排查 LCP 性能、分析 Heap 内存泄漏或调试 CSS**，首选官方 **Chrome DevTools MCP**；如果你需要 **日常安全复用主力 Chrome 登录态执行多步任务、严控安全边界并大幅节省 Token**，选 **Antigravity-Chrome**。

---

## ⚡ 省 Token 引擎：把多步操作压进一轮对话

AI 操控浏览器最容易“烧穿上下文”的两大元凶：**一是每点一下就多跑一轮对话**（反复重发整段历史上下文），**二是全页 JSON 快照与高频截图过于庞大**。**Antigravity-Chrome（Net.Coffee 优化版）** 从 MCP 协议层内置三项省 Token 能力，**挂载到 Antigravity、Codex、Claude Desktop、Cursor 任意客户端均通用生效**（搭配 [skill/SKILL.md](skill/SKILL.md) 效果最佳）：

<p align="center">
  <img src="docs/assets/token-benchmark.svg" alt="Antigravity-Chrome（Net.Coffee 优化版）省 Token 对比图" width="100%" />
</p>

- **单轮多步工作流（`browser_run_workflow`）**：一次传入最多 15 步顺序指令（导航 → 等待 → 填表 → 点击 → 提取正文/快照），在 Chrome 本地连续跑完并只返回精简结果，把 6 步任务从 **6 轮压成 1 轮（-83%）**。
- **局部作用域 + 紧凑快照（`browser_snapshot`）**：传入 `selector`（如 `"main"` / `"form"` / `"dialog[open]"`）并启用 `compact: true`，单行输出交互索引，单次快照体积直降 **81% ~ 93%**。
- **后台批量静默读页（`browser_batch_read`）**：一次并发静默读取最多 6 个网页正文并在 `finally` 中自动关闭临时标签页，零残留标签。

> 🧪 本地复现基准测算：运行 `npm run bench`（即 `node scripts/bench-tokens.mjs`）即可查看完整计算过程。

---

## 🛡 代码安全性：为什么禁得起逐行审计？

安全不是写在 README 里的口号，而是写死在代码与自动化攻击测试里的**硬性不变量（Hard Invariants）**。

<p align="center">
  <img src="docs/assets/architecture.svg" alt="Antigravity-Chrome 四层纵深安全架构图" width="100%" />
</p>

### 1. 零第三方运行时依赖（供应链免疫）
打开 [package.json](package.json) 即可看到：`dependencies` 字段**完全为空**。  
无论是 JSON-RPC 2.0 MCP 服务端（[server/index.mjs](server/index.mjs)），还是 RFC 6455 原生 WebSocket 桥接层（[server/ws-bridge.mjs](server/ws-bridge.mjs)），抑或是 PNG 图标生成器（[scripts/generate-icons.mjs](scripts/generate-icons.mjs)），**100% 基于 Node.js 原生标准库手写**，无需执行 `npm install`，彻底免疫第三方包投毒、后门依赖与隐蔽 `postinstall` 脚本。

### 2. 绝不破坏计算机（严格浏览器沙箱边界）
- **零主机执行面**：全仓库业务代码**绝不引入 `child_process`**，没有 Shell、没有 PowerShell、没有本地文件写入、没有注册表/系统服务修改、没有进程查杀。
- **零公网暴露与零遥测**：MCP 走纯 `stdio` 管道（随 Antigravity 启停自动生灭）；WebSocket 严格绑定 `127.0.0.1`（绝不监听 `0.0.0.0`），拓展 `content_security_policy` 显式锁定 `connect-src ws://127.0.0.1:* ws://localhost:*`，**从浏览器内核层面禁止向任何外部域名发起网络连接**。
- **零自动热更新**：绝不在后台静默拉取远程无签名补丁——你审查的源码就是你本机运行的全部代码。

### 3. 抗 DNS Rebinding 与跨站 WebSocket 劫持（CSWSH）
本机回环服务最容易被恶意网页跨站攻击，我们在 [server/ws-bridge.mjs](server/ws-bridge.mjs) 握手层实施**四重阻断**：
1. **严格校验 `Host` 头**：仅允许 `127.0.0.1:<port>` 或 `localhost:<port>`，彻底阻断 DNS Rebinding；
2. **严格校验 `Origin` 头**：仅允许 `^chrome-extension://[a-p]{32}$`，直接拒绝所有 `http://` / `https://` 网页连接；配置 `CHROME_MCP_EXTENSION_ID` 后更可**精确锁定到你本机唯一扩展 ID**；
3. **禁止 URL Query 传密钥**：`/bridge?token=...` 直接返回 HTTP `400`，防止密钥泄露到日志或代理；
4. **首帧 256-bit Pairing Token + 5 秒超时**：连接后必须首帧发送 64 位随机十六进制密钥，服务端使用 `crypto.timingSafeEqual` 恒定时间比对，失败或超时立即强制断开。

### 4. 最小权限 Manifest V3 & 零任意脚本执行
- **绝不申请高危权限**：[extension/manifest.json](extension/manifest.json) 仅申请 `tabs`、`tabGroups`、`scripting`、`storage`、`sidePanel`、`alarms`，**绝不申请 `debugger`、`cookies`、`downloads`、`history`、`bookmarks`、`nativeMessaging`、`userScripts`、`management`**。
- **零动态代码求值**：不提供 `browser_eval`，全仓库无 `eval()` / `new Function()`。所有页面操控全部基于 [dom-actions.js](extension/background/dom-actions.js) 中预定义的固定参数化 DOM 原语。
- **双层危险协议拦截、域名黑/白名单 & 内置支付护栏**：服务端与扩展均硬编码阻断 `chrome://`、`chrome-extension://`、`edge://`、`file://`、`javascript:`、`data:`、`about:`、`blob:`；支持自由切换 **黑名单模式**（禁止指定域名）或 **白名单模式**（仅允许访问指定受信任域名）；默认开启**支付与收银台保护**（拦截常见网银、支付宝、微信支付、Stripe、PayPal 及 `/checkout`、`/pay/`、`/payment` 等路由）。
- **AI 标签防泛滥 & 零误关保护**：默认限制最多同时存在 **3 个 AI 打开的标签**（超出自动关闭最早的 AI 标签，支持 `1/2/3/5/不限制`），支持 **一键清空 AI 标签** 与 **空闲 5/15/30 分钟自动关闭**；自动清理仅针对 AI 自己创建的标签，绝不误关用户原有标签或整个浏览器窗口。
- **网页内 `Esc` 即时刹停**：自动化运行时顶部横幅常驻 **`■ 停止 (Esc)`** 按钮，按键盘 `Esc` 或点击按钮立即触发急停，无需切回侧边栏。
- **密码双层保护 & 审计日志定时清理**：`browser_snapshot` **永不回显密码框明文**（仅返回 `masked: true` 与 `valueLength`）；本地审计日志结合 DOM 返回的 `isPassword` 标志 100% 自动脱敏为 `•••••• (password)`，并支持侧边栏配置自动清理周期（`1 小时` / `8 小时` / `1 天` / `7 天` / `30 天` / `手动`）。

> ℹ️ **客观边界提示**：默认路由护栏可自动阻断常见支付网关与网银，但无法识别普通后台里的业务高危按钮（如删除云资源、修改生产配置、批量发布）；高敏感账号建议搭配侧边栏「操作前审批」模式或独立 Chrome 用户配置使用。完整威胁模型请参阅 [SECURITY.md](SECURITY.md)。

---

## ⚡ 项目稳定性设计：告别掉线与失控

很多开源 Chrome Manifest V3 自动化插件用一会儿就“断联、点不中、表单填不上、AI 卡死”。本项目针对 MV3 与现代前端应用做了 5 项专项工程稳定性加固：

| 常见顽疾 | Antigravity-Chrome 的工程解决方案 |
| :--- | :--- |
| **MV3 Service Worker 30 秒休眠掉线** | **四重保活与自愈机制**：20 秒 WebSocket 心跳 Ping + `chrome.alarms` 0.5 分钟重连看门狗 + Side Panel 活跃 Keepalive Port + `chrome.runtime.onStartup` 随 Chrome 启动自动重连。 |
| **SW 重启后 UI 显示“假在线”** | 所有配置持久化于 `chrome.storage.local`，会话状态存入 `chrome.storage.session`；每次唤醒自动与真实 `socket.readyState` 强一致对账并刷新工具栏极光紫在线状态点与急停角标。 |
| **AI 连续操作把标签页开爆** | 内置 **AI 标签数量上限（默认 3 个，可调 1/2/3/5/不限制）** 与 **空闲自动清理（5/15/30 分钟）**，侧边栏支持一键清空 AI 标签组，并可开启 **后台打开（不抢焦点）** 避免打断当前浏览。 |
| **React / Vue / Angular 受控登录框填值无效** | `browser_type` 与 `browser_fill_form` 不直接粗暴改 `el.value`，而是调用 `HTMLInputElement.prototype` 原生 value setter 并完整派发 `focus` → `InputEvent('input')` → `change` → 表单 `requestSubmit()`，原生兼容主流 SPA 框架。 |
| **动态页面元素找不到 / Shadow DOM 点不到** | `browser_snapshot` 自动穿透开放 `Shadow DOM`，过滤不可见元素并为每个可交互节点打上确定性 `data-mcp-pilot-ref="eN"` 标签，结合 `aria-label` / `<label for>` / `placeholder` 提取精准语义，显著减少 AI 点错或幻觉。 |
| **页面卡死导致整个 AI 对话挂起** | **全链路防御性超时与资源封顶**：单次工具调用内置 30s/45s 超时保护；RFC 6455 帧解析器严格支持分片帧与 16MB 单帧上限（防 OOM）；WebSocket 断开或触发急停瞬间立即 reject 全部挂起请求，绝不死锁。 |

---

## 📦 拓展目录与仓库结构

本仓库已直接包含完整可读的 **Chrome Manifest V3 拓展文件（`extension/` 目录，含精确 16×16 / 48×48 / 128×128 PNG 图标）** 与 **零依赖本地 MCP 服务端（`server/` 目录）**，无需构建编译，下载即可加载：

```text
Antigravity-Chrome/
├── extension/                       # 🧩 Chrome Manifest V3 拓展目录（加载解压拓展时直接选此目录！）
│   ├── manifest.json                #    MV3 清单（反重力 Net.Coffee 优化版 · 最小权限 · 严格 CSP）
│   ├── icons/                       #    精确尺寸 PNG 图标（16x16 / 48x48 / 128x128）
│   ├── background/
│   │   ├── service-worker.js        #    MV3 后台服务：回环 WS、保活看门狗、安全护栏、脱敏审计
│   │   └── dom-actions.js           #    固定参数化 DOM 操作原语（快照、点击、输入、批量填表等）
│   └── sidepanel/
│       ├── sidepanel.html           #    侧边栏控制台（急停、配对、三档模式、黑名单、日志）
│       ├── sidepanel.css            #    原生 Light/Dark 双主题自适应样式
│       └── sidepanel.js             #    中/英双语无内联脚本交互控制器
├── server/                          # 🔌 零依赖本地 MCP Server（Node.js >= 20）
│   ├── index.mjs                    #    MCP JSON-RPC 2.0 over stdio 入口
│   ├── ws-bridge.mjs                #    原生 RFC 6455 安全 WebSocket 桥（仅 127.0.0.1）
│   └── tools-schema.mjs             #    22 个工具 Schema 与服务端前置安全校验
├── skill/
│   └── SKILL.md                     # ⚡ Antigravity 省 Token 自动化调用规范技能
├── AI_SETUP.md                      # 🤖 面向 Antigravity 的全自动安装指南
├── tests/
│   └── security-and-protocol.test.mjs # ✅ 自动化攻击模拟 + MCP 协议端到端 + MV3 静态审计测试
├── scripts/
│   ├── generate-icons.mjs           #    纯 Node.js 4x 超采样 Antigravity 风格 PNG 图标生成器
│   └── bench-tokens.mjs             #    本地可复现省 Token 与上下文载荷基准脚本
├── docs/
│   ├── README_EN.md                 #    完整英文文档
│   └── assets/                      #    矢量 Banner、架构图、侧边栏预览图与安装示意截图
├── SECURITY.md                      #    安全架构与审计白皮书
└── CHROMEWEBSTORE.md                #    Chrome Web Store 提审元数据与权限说明
```

---

## 🧰 全部 22 个结构化 MCP 工具

> 所有工具均采用强类型参数化设计，**零 `eval` / 零任意脚本执行**；涉及密码的字段永不回显且日志自动脱敏。

#### ⚡ 省 Token 批处理与并发（2）

| 工具 | 说明 | 类型 |
| :--- | :--- | :---: |
| `browser_run_workflow` | 单轮顺序执行最多 15 步操作（可选 `closeTabOnDone: true` 跑完自动关闭 AI 标签），大幅削减对话轮次 | 复合 |
| `browser_batch_read` | 静默后台并发读取最多 6 个网页正文并在结束后自动清理临时标签页 | 只读 |

#### 📑 状态与标签页（5）

| 工具 | 说明 | 类型 |
| :--- | :--- | :---: |
| `browser_status` | 查询连接状态、权限/黑白名单模式、AI 标签上限与数量、支付护栏与活动标签页 | 只读 |
| `browser_list_tabs` | 列出所有标签页，自动标注黑/白名单、支付保护与受保护系统页 | 只读 |
| `browser_open_tab` | 新建标签页并归入紫色 `Antigravity` 标签组（遵循 AI 标签上限自动回收旧标签与后台不抢焦点设置） | 交互 |
| `browser_switch_tab` | 切换到指定标签页并置前窗口（受黑/白名单保护） | 交互 |
| `browser_close_tab` | 关闭指定标签页（受黑/白名单保护） | 交互 |

#### 🧭 页面导航（4）

| 工具 | 说明 | 类型 |
| :--- | :--- | :---: |
| `browser_navigate` | 导航至目标 `http(s)://` 网址并等待加载完成 | 交互 |
| `browser_go_back` | 浏览器后退 | 交互 |
| `browser_go_forward` | 浏览器前进 | 交互 |
| `browser_reload` | 刷新当前页面（可选跳过缓存） | 交互 |

#### 👁 多模态感知（3）

| 工具 | 说明 | 类型 |
| :--- | :--- | :---: |
| `browser_snapshot` | 生成交互元素树（支持 `selector` 局部扫描 + `compact` 省 Token 紧凑模式，密码不回显） | 只读 |
| `browser_read_page` | 提取页面标题与干净正文文本（支持选择器限定与分页） | 只读 |
| `browser_screenshot` | 截取当前可见标签页，返回原生 MCP PNG/JPEG 图像 | 只读 |

#### 🖱 交互与自动登录（8）

| 工具 | 说明 | 类型 |
| :--- | :--- | :---: |
| `browser_click` | 按 `ref` 或选择器点击元素（自动滚动、派发完整 Pointer/Mouse 事件） | 交互 |
| `browser_type` | 向输入框/密码框/富文本输入文本（兼容 React/Vue/Angular，密码自动脱敏） | 交互 |
| `browser_fill_form` | 一键批量填表与自动登录（文本、密码、复选框、单选、下拉框 + 提交） | 交互 |
| `browser_select` | 按值或显示文案选择 `<select>` 下拉项 | 交互 |
| `browser_press_key` | 派发键盘按键与修饰键（`Enter` / `Tab` / `Escape` 等） | 交互 |
| `browser_hover` | 鼠标悬停触发下拉菜单或 Tooltip | 只读 |
| `browser_scroll` | 按方向/像素滚动页面，或滚动指定元素至视口 | 只读 |
| `browser_wait_for` | 等待文字出现/消失、选择器就绪或固定延时 | 只读 |

---

## 🧪 本地一键安全自检

无需安装任何第三方测试框架，直接运行原生测试套件即可复现全部攻击拦截与协议测试：

```bash
npm test
```

> 每次推送都会触发 GitHub Actions [Security & Protocol CI](https://github.com/AIFansX/Antigravity-Chrome/actions/workflows/ci.yml) 自动校验：DNS Rebinding 拦截、跨站 Origin 阻断、错误 Token 断开、危险协议阻断、MCP 端到端调用，以及零依赖 / 零 `eval` / 零 `child_process` / 精确 PNG 尺寸静态审计。

---

## 🤝 Contributors & 致谢

感谢以下生态与智能体平台在架构设计、安全审计与工程协同中的贡献与支持：

<div align="center">

| Contributor / Ecosystem | Role |
| :---: | :--- |
| **AIFansX** | 项目发起人、安全需求定义与开源维护（反重力 Net.Coffee 优化版） |
| **Google** | Chrome Manifest V3 平台、Web 安全标准与开放开发者生态 |
| **Gemini** | 多模态推理与代码安全审计模型支持 |
| **Antigravity（反重力）** | 核心架构设计、零依赖 MCP 服务端实现、自动化安全测试与双语文档共创 |

</div>

---

## 📄 开源协议

本项目基于 [MIT License](LICENSE) 开源（社区独立项目，非 Google 官方产品），欢迎 Star、Fork、安全审计反馈与 PR！
