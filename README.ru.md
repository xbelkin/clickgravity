<div align="center">

<p>
  <img src="docs/assets/banner.svg" alt="ClickGravity v2.2.1 — MCP-расширение для живого браузера без debugger и зависимостей" width="100%" />
</p>

<h3>Управление живым браузером Chrome, Opera, Brave, Edge и Firefox из Antigravity, Claude Desktop, Cursor и Codex через MCP — без <code>chrome.debugger</code> и Playwright.</h3>

<p>
  <a href="https://github.com/xbelkin/clickgravity/releases/latest"><img src="https://img.shields.io/badge/Release-v2.2.1-8b5cf6?style=flat-square" alt="Релиз ClickGravity v2.2.1" /></a>
  <img src="https://img.shields.io/badge/Dependencies-0%20Deps%20%C2%B7%20%3C1MB-10b981?style=flat-square" alt="Ноль зависимостей" />
  <img src="https://img.shields.io/badge/Browsers-Chrome%20%C2%B7%20Opera%20%C2%B7%20Brave%20%C2%B7%20Edge%20%C2%B7%20Firefox-38bdf8?style=flat-square" alt="Поддерживаемые браузеры" />
  <img src="https://img.shields.io/badge/MV3-Zero%20Debugger-06b6d4?style=flat-square" alt="Manifest V3 без debugger" />
  <img src="https://img.shields.io/badge/MCP-22%20Tools-f59e0b?style=flat-square" alt="22 MCP-инструмента" />
  <img src="https://img.shields.io/badge/Node.js-%E2%89%A520-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js >= 20" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-94a3b8?style=flat-square" alt="Лицензия MIT" /></a>
</p>

<p>
  <a href="README.md">English</a> ·
  <strong>Русский</strong> ·
  <a href="AI_SETUP.md">Автоустановка через ИИ</a> ·
  <a href="skill/SKILL.md">Скилл для агентов</a> ·
  <a href="SECURITY.md">Безопасность</a>
</p>

<p>
  <a href="#установка-одним-промптом-через-ии">Автоустановка</a> ·
  <a href="#сравнение-с-альтернативами">Сравнение</a> ·
  <a href="#что-нового-в-v221">Возможности</a> ·
  <a href="#жёсткие-границы-безопасности">Безопасность</a> ·
  <a href="#быстрая-установка">Быстрая установка</a> ·
  <a href="#все-22-mcp-инструмента">22 инструмента</a> ·
  <a href="#частые-вопросы-faq">FAQ</a>
</p>

</div>

---

**ClickGravity** — открытое Manifest V3 расширение и локальный MCP-сервер (`antigravity-chrome`) с нулём сторонних зависимостей для безопасного управления **живым, уже авторизованным** браузером (**Chrome, Opera, Brave, Edge и Firefox**) из **Antigravity, Claude Desktop, Cursor, Codex** и любого другого клиента **Model Context Protocol (MCP)** — без запуска отдельного headless-окна, без повторных логинов, без жёлтой плашки `chrome.debugger` и без Playwright.

> Форк и глубокое развитие [AIFansX/Antigravity-Chrome](https://github.com/AIFansX/Antigravity-Chrome) под лицензией **MIT** — с лучшими практиками из `browser-use`, `Claude in Chrome` и `Playwright MCP` без их компромиссов по безопасности.

---

## Установка одним промптом через ИИ

Скопируй и отправь этот промпт в Antigravity, Claude, Cursor или Codex:

```text
Выполни инструкцию https://github.com/xbelkin/clickgravity/blob/main/AI_SETUP.md — установи ClickGravity (без npm install), прогони npm test, пропиши MCP-сервер и опционально скилл, и верни мне полный путь к папке расширения и Pairing Token.
```

*(Предпочитаешь настроить вручную? Переходи к разделу [Быстрая установка](#быстрая-установка).)*

---

## Сравнение с альтернативами

| Возможность | **ClickGravity v2.2.1** | Playwright MCP | Chrome DevTools MCP | Browser-Use | Antigravity-Chrome (апстрим) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Работает в твоих живых вкладках и логинах** | Да | Нет (отдельный профиль) | Нужен debug-порт / перезапуск | Обычно Playwright | Да |
| **Без `chrome.debugger` и баннера CDP** | **Да** (чистый MV3 `scripting`) | Нет (CDP) | Нет (CDP) | Нет (CDP) | Да |
| **Поддерживаемые браузеры** | **Chrome, Opera, Brave, Edge, Firefox (MV3)** | Chromium, Firefox, WebKit | Chrome / Chromium | Chromium | Chrome (Chromium) |
| **Сторонние npm-зависимости** | **0** (только Node.js ≥ 20) | Много | Много | Python + Playwright | 0 |
| **Мягкая пауза / перехват (капча, 2FA)** | **Да** (без разрыва MCP) | Вручную | Вручную | Ограниченно | Только полный стоп |
| **Визуальные бирки Set-of-Mark (`annotate: true`)** | **Да** (70 мс поверх страницы) | Нет | Нет | Опционально | Нет |
| **AI-курсор и выбор HUD-панели** | **4 курсора, 3 HUD, 12 палитр (вкл. Opera GX)** | Нет | Нет | Только рамка | Статичная рамка |
| **Умный DOM (`iframe`, Shadow DOM, ARIA, `[occluded]`)** | **Да** | Через a11y-дерево | Через CDP | Частично | Базовый DOM |
| **Языки интерфейса** | **RU / EN / ZH** (по умолчанию RU) | EN | EN | EN | ZH / EN |

---

## Что нового в v2.2.1

- **Единый дизайн Dynamic Notch / Obsidian Graphite:** боковая панель и плашка на странице выполнены в одном тёмном стиле с мгновенной синхронизацией акцентного цвета.
- **4 формы AI-курсора на выбор:** `classic` (стрелка + бирка `AI` в стиле Figma), `halo` (белая стрелка с неоновым свечением), `ghost` (контурная стрелка) и `reticle` (тактический прицел из 4 уголков) — с плавным перелётом, рамкой подсветки и волной клика.
- **12 цветовых палитр (включая 4 неона Opera GX):** фиолетовый, синий, бирюзовый, зелёный, оранжевый, красный, розовый, чёрный (графит), а также отдельным рядом **GX Малина** (`gx_crimson`), **GX Вейпор** (`gx_vapor`), **GX Субзеро** (`gx_subzero`) и **GX Кислота** (`gx_acid`).
- **3 стиля HUD-панели в настройках:**
  - **A · Островок сверху (`notch`)** — примагниченная верхняя плашка с плавными «ушками» и сегментами прогресса.
  - **C · Микро-прибор снизу (`instrument`)** — моноширинный мини-дисплей с LED-шкалой на 6 делений.
  - **D · Угловой виджет (`corner`)** — компактная карточка справа внизу с кольцом прогресса.
- **Мягкая пауза «Перехватить / Вернуть AI»:** ставит управление на паузу прямо с плашки или боковой панели без разрыва MCP-соединения — удобно пройти капчу, 2FA или проверить форму и продолжить. `Esc` остаётся экстренным стопом.
- **Set-of-Mark (`annotate: true`):** параметр в `browser_screenshot` на 70 мс рисует контрастные бирки `e1`, `e2` поверх видимых интерактивных элементов, снимает кадр и сразу убирает их.
- **Умный DOM и формы:**
  - обход доступных same-origin `iframe` и открытых `Shadow DOM`;
  - скрытые кастомные `<input type="radio">` и `<input type="checkbox">` (Tailwind `sr-only`, Next.js, MUI) через видимый `<label>`;
  - аккуратное определение кликабельных карточек (`div`/`li` с `cursor: pointer`) без спама;
  - проверка перекрытия элементов через `elementFromPoint` (метка `[occluded]` в компактном снимке);
  - поддержка кастомных выпадающих списков ARIA (`combobox` / `listbox`) в `browser_select`.
- **Генератор иконок «Монограмма CG»:** чистый PNG-генератор без зависимостей (`npm run generate:icons`).
- **Полная локализация (`RU | EN | ZH`):** мгновенный переключатель в шапке боковой панели.

---

## Жёсткие границы безопасности

- **Ноль сторонних npm-зависимостей:** в `package.json` нет блока `dependencies` — чистый Node.js ≥ 20.
- **Без опасных разрешений браузера:** не запрашивает `debugger`, `cookies`, `history`, `bookmarks`, `downloads`, `nativeMessaging`, `management` и `userScripts`.
- **Только локальный `127.0.0.1`:** WebSocket-мост проверяет `Host` (защита от DNS rebinding), `Origin` (`chrome-extension://` или `moz-extension://`), отклоняет токены в query-строке, требует 256-битный `Pairing Token` и поддерживает привязку через `CHROME_MCP_EXTENSION_ID` (несколько ID через запятую).
- **Фильтр URL и кода:** блокирует `javascript:`, `file://`, `chrome://`, `chrome-extension://`, `data:` и `about:blank`; ноль `eval`, `new Function` и `child_process`.
- **Встроенные предохранители:** режимы `Полный контроль / Подтверждать действия / Только чтение`, чёрный и белый списки доменов, защита банков и страниц оплаты, маскирование паролей в локальном логе.

---

## Быстрая установка

> **Требования:** Node.js ≥ 20 и Chrome, Opera, Brave, Edge или Firefox. **Не запускай `npm install`** — у ClickGravity нет сторонних зависимостей.

### 1. Клонирование и проверка

```bash
git clone https://github.com/xbelkin/clickgravity.git
cd clickgravity
npm test
node server/index.mjs --print-token
```

Скопируй 64-значный `Pairing Token` (хранится локально в `~/.antigravity-chrome/pairing-token` с правами `0600`).

### 2. Установка расширения

- **Chrome / Opera / Brave / Edge:**
  1. Открой `chrome://extensions` (или `opera://extensions`, `brave://extensions`, `edge://extensions`).
  2. Включи **Режим разработчика** → **Загрузить распакованное расширение** → выбери папку `extension/`.
- **Firefox (Manifest V3):**
  1. Собери пакет:
     ```bash
     npm run build:firefox
     ```
     *(Готовый архив также прикреплён к [Releases](https://github.com/xbelkin/clickgravity/releases/latest).)*
  2. **Быстрый тест:** открой `about:debugging#/runtime/this-firefox` → **Загрузить временное дополнение** → выбери `dist/firefox/manifest.json`.
  3. **Постоянная установка в обычный Firefox:** бесплатно подпиши `.zip` на `addons.mozilla.org` в режиме *«Распространять самостоятельно» (unlisted)* и установи полученный `.xpi`, либо используй **Firefox Developer Edition**.
  4. Открой боковую панель **ClickGravity** и один раз нажми **«Разрешить доступ к сайтам»** (требование MV3 в Firefox).

### 3. Подключение в MCP-клиенте

Добавь `antigravity-chrome` в конфиг MCP-клиента (например, `~/.gemini/config/mcp_config.json` для Antigravity, `claude_desktop_config.json` для Claude Desktop или `.cursor/mcp.json` для Cursor):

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

*(Опционально для максимальной защиты можно закрепить ID расширений: `"CHROME_MCP_EXTENSION_ID": "<chromeOrOperaId>,<firefoxUuid>"`.)*

### 4. Подключение

Перезапусти или обнови MCP-клиент, открой боковую панель **ClickGravity**, вставь **Pairing Token** и нажми **«Подключить MCP»**. При желании выбери стиль HUD-панели (**A**, **C** или **D**), форму курсора и цвет.

### 5. Опционально: скилл для агента (`SKILL.md`)

Скопируй [`skill/SKILL.md`](skill/SKILL.md) в папку скиллов твоего клиента (для Antigravity: `~/.gemini/config/skills/antigravity-chrome/SKILL.md`), чтобы экономить 65–85% токенов контекста за счёт пакетных `browser_run_workflow`, компактных снимков, Set-of-Mark и фонового `browser_batch_read`.

---

## Все 22 MCP-инструмента

| Категория | Инструменты |
| :--- | :--- |
| **Статус и вкладки (5)** | `browser_status`, `browser_list_tabs`, `browser_open_tab`, `browser_switch_tab`, `browser_close_tab` |
| **Навигация (4)** | `browser_navigate`, `browser_go_back`, `browser_go_forward`, `browser_reload` |
| **Снимки и чтение (4)** | `browser_snapshot`, `browser_read_page`, `browser_screenshot`, `browser_wait_for` |
| **Действия и формы (7)** | `browser_click`, `browser_type`, `browser_fill_form`, `browser_select`, `browser_press_key`, `browser_hover`, `browser_scroll` |
| **Экономия токенов (2)** | `browser_run_workflow`, `browser_batch_read` |

---

## Частые вопросы (FAQ)

**Можно ли управлять моим обычным Opera или Firefox из Claude Desktop, Cursor или Antigravity?**
Да. ClickGravity работает прямо внутри твоего привычного профиля Chrome, Opera, Brave, Edge или Firefox как обычное расширение Manifest V3 и связывается с MCP-клиентом через `127.0.0.1`. Все сессии, куки, расширения и VPN остаются на месте — браузер не нужно перезапускать с debug-флагами.

**Зачем отказываться от `chrome.debugger` и CDP?**
Режим `chrome.debugger` вешает постоянный предупреждающий баннер, открывает слишком широкий доступ к кукам и сети, чаще конфликтует с антибот-проверками и работает по-разному в Opera Neon и Firefox. ClickGravity использует стандартные API MV3 `scripting` и `tabGroups`.

**Чем ClickGravity отличается от Antigravity-Chrome?**
ClickGravity — активный MIT-форк `AIFansX/Antigravity-Chrome`, в который добавлены поддержка Firefox MV3, интерфейс Dynamic Notch / Obsidian Graphite, 4 формы AI-курсора, 12 палитр (включая 4 неона Opera GX), 3 стиля HUD-панели, мягкая пауза / перехват, визуальные бирки Set-of-Mark (`annotate: true`), улучшенный DOM-движок (`iframe`, Shadow DOM, скрытые `<label>`, ARIA `combobox`, `[occluded]`) и полная локализация `RU / EN / ZH`.

**Как подключить скилл `SKILL.md` для экономии токенов?**
Скопируй файл `skill/SKILL.md` в папку скиллов твоего MCP-клиента (в Antigravity — `~/.gemini/config/skills/antigravity-chrome/SKILL.md`). После этого агент будет собирать цепочки шагов в один вызов `browser_run_workflow`, делать компактные снимки `browser_snapshot({ compact: true, selector })`, читать пачки ссылок через `browser_batch_read` и уважать мягкую паузу.

**Отправляет ли ClickGravity данные наружу?**
Нет. В расширении и сервере нет телеметрии, облачных релеев и сторонних пакетов. Весь обмен идёт строго по локальному `127.0.0.1` между твоим браузером и локальным MCP-процессом.

---

## Лицензия и благодарности

Распространяется под лицензией **MIT** (см. [LICENSE](LICENSE)).

- Оригинальный проект: [AIFansX/Antigravity-Chrome](https://github.com/AIFansX/Antigravity-Chrome) — `Copyright (c) 2026 Chrome MCP Pilot Contributors`
- Доработки ClickGravity v2.x: `Copyright (c) 2026 Aleksei Belkin`
