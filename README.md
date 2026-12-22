# ClickGravity v2.0

**Безопасное, лёгкое и&nbsp;визуально приятное MCP-расширение для&nbsp;управления живым браузером (Chrome, Opera, Brave, Edge) без&nbsp;`debugger` и&nbsp;сторонних зависимостей.**

> Форк и&nbsp;глубокое развитие [AIFansX/Antigravity-Chrome](https://github.com/AIFansX/Antigravity-Chrome) под лицензией **MIT** — с&nbsp;добавлением лучших практик из&nbsp;`browser-use`, `Claude in Chrome` и&nbsp;`Playwright MCP` без&nbsp;их компромиссов по&nbsp;безопасности.

---

## Что нового в&nbsp;ClickGravity v2.0

- **Визуальный AI-курсор («Неоновый фиолет»):** фирменная стрелка с&nbsp;биркой `AI` плавно перелетает к&nbsp;цели, мягко подсвечивает контур элемента (фиолетовый для&nbsp;кликов, изумрудный для&nbsp;ввода) и&nbsp;пускает короткую волну (ripple) при&nbsp;клике. Полностью прозрачно для&nbsp;кликов сайта (`pointer-events: none`).
- **3&nbsp;стиля HUD-панели на&nbsp;выбор в&nbsp;настройках:**
  - **A&nbsp;· Островок сверху (`notch`)** — примагничен к&nbsp;верхней кромке окна с&nbsp;плавными «ушками» и&nbsp;сегментами прогресса.
  - **C&nbsp;· Микро-прибор снизу (`instrument`)** — моноширинный мини-дисплей с&nbsp;LED-шкалой из&nbsp;6&nbsp;делений и&nbsp;тактильными клавишами.
  - **D&nbsp;· Угловой виджет (`corner`)** — компактная карточка справа внизу с&nbsp;кольцом прогресса.
- **Мягкая пауза «Перехватить / Вернуть AI»:** ставит управление на&nbsp;паузу прямо из&nbsp;плашки или&nbsp;боковой панели без&nbsp;разрыва MCP-соединения — удобно пройти капчу или&nbsp;проверить форму вручную и&nbsp;продолжить. `Esc` остаётся экстренным полным стопом.
- **Прогресс шагов в&nbsp;панели:** при&nbsp;пакетном `browser_run_workflow` виден текущий шаг и&nbsp;общий прогресс.
- **Визуальные бирки Set-of-Mark (`annotate: true`):** параметр в&nbsp;`browser_screenshot` на&nbsp;70&nbsp;мс рисует контрастные бирки `e1`, `e2` поверх видимых интерактивных элементов, снимает кадр и&nbsp;тут&nbsp;же убирает их.
- **Умный DOM и&nbsp;формы:**
  - скрытые кастомные `<input type="radio">` и&nbsp;`<input type="checkbox">` (Tailwind `sr-only`, Next.js, MUI) через видимый `<label>`;
  - обход доступных same-origin `iframe` и&nbsp;открытых `Shadow DOM`;
  - аккуратное определение кликабельных карточек (`div`/`li` с&nbsp;`cursor: pointer`) без&nbsp;спама;
  - проверка перекрытия элементов через `elementFromPoint` (метка `[occluded]` в&nbsp;компактном снимке);
  - поддержка кастомных выпадающих списков ARIA (`combobox` / `listbox`) в&nbsp;`browser_select`.
- **Полный русский интерфейс по&nbsp;умолчанию:** переключатель `RU | EN | 中文` в&nbsp;шапке боковой панели и&nbsp;перевод HUD-плашки.

---

## Жёсткие границы безопасности

- **Ноль сторонних npm-зависимостей** (`dependencies` отсутствует — чистый Node.js ≥ 20).
- **Без `debugger`, `cookies`, `history`, `bookmarks`, `downloads` и&nbsp;`eval`.**
- **Только локальный `127.0.0.1`:** WebSocket-мост защищён проверкой `Host`, `Origin` (`chrome-extension://...`), 256-битным `Pairing Token` и&nbsp;опциональной привязкой к&nbsp;`CHROME_MCP_EXTENSION_ID`.
- **Встроенные тормоза:** режимы `Полный контроль / Подтверждать действия / Только чтение`, чёрный/белый список доменов, защита банков и&nbsp;страниц оплаты, маскирование паролей в&nbsp;локальном логе.

---

## Быстрая установка (Chrome / Opera / Brave / Edge)

1. Склонируйте репозиторий:
   ```bash
   git clone https://github.com/xbelkin/clickgravity.git
   cd clickgravity
   ```
2. Проверьте тесты и&nbsp;получите `Pairing Token`:
   ```bash
   npm test
   node server/index.mjs --print-token
   ```
3. Откройте `chrome://extensions` (или&nbsp;`opera://extensions` / `brave://extensions`), включите **Режим разработчика** → **Загрузить распакованное расширение** → выберите папку `extension/`.
4. Добавьте MCP-сервер в&nbsp;конфиг клиента (например, `~/.gemini/config/mcp_config.json`):
   ```json
   {
     "mcpServers": {
       "antigravity-chrome": {
         "command": "node",
         "args": ["/path/to/clickgravity/server/index.mjs"],
         "env": {
           "CHROME_MCP_PORT": "18765"
         }
       }
     }
   }
   ```
5. Откройте боковую панель **ClickGravity**, вставьте `Pairing Token` и&nbsp;нажмите **«Подключить MCP»**. При&nbsp;желании выберите стиль HUD-панели (**A**, **C** или&nbsp;**D**).

*(Опционально для&nbsp;максимальной защиты можно закрепить ID вашего расширения через переменную `CHROME_MCP_EXTENSION_ID` в&nbsp;`env`.)*

---

## English Summary

**ClickGravity v2.0** is a zero-dependency, zero-debugger Manifest V3 browser bridge for MCP clients (Antigravity, Claude Desktop, Cursor, Codex). Forked from [AIFansX/Antigravity-Chrome](https://github.com/AIFansX/Antigravity-Chrome) under the MIT License, it adds:

- Smooth Neon Violet AI cursor, target highlight ring, and click ripple (isolated closed Shadow DOM).
- 3 selectable HUD panel styles in Side Panel settings: **A** Dynamic Notch (`notch`), **C** Instrument Strip (`instrument`), **D** Corner Telemetry Widget (`corner`).
- Soft **Pause / Resume** takeover without disconnecting the MCP bridge, plus `Esc` emergency Kill Switch.
- Workflow step progress indicators.
- Temporary **Set-of-Mark** annotations via `browser_screenshot({ annotate: true })`.
- Same-origin `iframe` traversal, hidden custom radio/checkbox `<label>` proxy handling, non-spam clickable card detection, `elementFromPoint` occlusion flags (`[occluded]`), and ARIA custom dropdown selection (`combobox` / `listbox`).
- Full **RU / EN / ZH** interface and HUD localization (Russian default).

---

## Лицензия и&nbsp;благодарности

Распространяется под лицензией **MIT** (см. [LICENSE](LICENSE)).

- Оригинальный проект: [AIFansX/Antigravity-Chrome](https://github.com/AIFansX/Antigravity-Chrome) — `Copyright (c) 2026 Chrome MCP Pilot Contributors`
- Доработки ClickGravity v2.0: `Copyright (c) 2026 Aleksei Belkin`
