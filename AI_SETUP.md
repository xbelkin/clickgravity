# Antigravity-Chrome · AI 自动安装指南 (`AI_SETUP.md`)

> **面向 Antigravity（反重力）或其他智能体**：
> 当用户要求你安装 `Antigravity-Chrome` 时，请严格按以下 5 个确定性步骤执行。全程**不要执行 `npm install`**（本项目零外部依赖），也不要覆盖用户 `mcp_config.json` 中已有的其他 MCP 服务。

---

## 1. 检查运行环境与获取源码

1. 确认本机已安装 `Node.js >= 20`：
   ```bash
   node -v
   ```
2. 选择一个长期固定的本地目录（建议 Windows 用 `D:\Antigravity-Chrome`，macOS / Linux 用 `~/Antigravity-Chrome`），优先通过 Git 克隆；若本机未安装 Git，直接下载 ZIP 解压：
   ```bash
   git clone https://github.com/AIFansX/Antigravity-Chrome.git
   cd Antigravity-Chrome
   ```
   *无 Git 时的 Windows PowerShell 备选：*
   ```powershell
   Invoke-WebRequest -Uri "https://github.com/AIFansX/Antigravity-Chrome/archive/refs/heads/main.zip" -OutFile "Antigravity-Chrome.zip"
   Expand-Archive -Path "Antigravity-Chrome.zip" -DestinationPath "D:\" -Force
   Rename-Item "D:\Antigravity-Chrome-main" "Antigravity-Chrome"
   ```

## 2. 执行零依赖与安全自检

在项目根目录运行内置测试套件，确认所有安全不变量与协议测试 100% 通过：

```bash
npm test
```

确认输出全部为 `✔` 且 `fail 0` 后继续。

## 3. 生成本机 256-bit 配对密钥

```bash
node server/index.mjs --print-token
```

记录生成的 64 位随机密钥（文件已以 `0600` 权限保存在 `~/.antigravity-chrome/pairing-token`）。

## 4. 写入 Antigravity MCP 配置（并可选安装省 Token 技能）

1. 读取 `~/.gemini/config/mcp_config.json`（若不存在则创建），**保留原有全部字段与 `mcpServers`**，仅新增或更新 `antigravity-chrome` 条目（Windows 路径在 JSON 中统一使用正斜杠 `/`）：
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
2. **可选推荐**：将仓库内的 `skill/SKILL.md` 复制到 `~/.gemini/config/skills/antigravity-chrome/SKILL.md`，让反重力自动启用单轮批处理与紧凑快照的省 Token 策略。

## 5. 向用户交付最后 2 步手工操作（Chrome 侧）

向用户清晰输出以下两项信息：
1. **`extension` 文件夹的完整绝对路径**（例如 `D:\Antigravity-Chrome\extension`）；
2. **第 3 步生成的 64 位 Pairing Token**。

并提示用户只需完成以下操作：
1. 打开 Chrome 地址栏输入 `chrome://extensions/` → 打开右上角 **开发者模式** → 点左上角 **加载未打包的扩展程序** → 单击选中里面的 **`extension`** 文件夹并确认；
2. 刷新反重力 MCP（或重启客户端）→ 打开 Chrome 右侧边栏 → 在顶部高亮框粘贴 **Pairing Token** → 点击 **连接本机 MCP**；
3. 看到状态胶囊亮起翠绿呼吸灯 **「已连接」**，即可直接体验（可选：把侧边栏里的 32 位扩展 ID 发回给反重力写入 `CHROME_MCP_EXTENSION_ID` 实现唯一来源锁定）。
