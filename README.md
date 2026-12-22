# ClickGravity v2.2

**Безопасное, лёгкое и&nbsp;визуально приятное MCP-расширение для&nbsp;управления живым браузером (Chrome, Opera, Brave, Edge и&nbsp;Firefox) без&nbsp;`debugger` и&nbsp;сторонних зависимостей.**

> Форк и&nbsp;глубокое развитие [AIFansX/Antigravity-Chrome](https://github.com/AIFansX/Antigravity-Chrome) под лицензией **MIT** — с&nbsp;добавлением лучших практик из&nbsp;`browser-use`, `Claude in Chrome` и&nbsp;`Playwright MCP` без&nbsp;их компромиссов по&nbsp;безопасности.

---

## Что нового в&nbsp;ClickGravity v2.1

- **Единый дизайн Dynamic Notch / Obsidian Graphite:** боковая панель теперь выполнена в&nbsp;том&nbsp;же стиле, что и&nbsp;верхний «Островок» на&nbsp;странице — примагниченная тёмная шапка, лаконичные кнопки управления и&nbsp;живой акцентный цвет по&nbsp;всему интерфейсу.
- **4&nbsp;формы AI-курсора на&nbsp;выбор:**
  - `classic` — **Стрелка + бирка AI** (Figma-стиль)
  - `halo` — **Белая стрелка с&nbsp;нимбом** (мягкое неоновое свечение)
  - `ghost` — **Контурная стрелка** (прозрачная с&nbsp;неоновым краем)
  - `reticle` — **Тактический прицел** (4&nbsp;уголка вокруг точки клика)
- **12&nbsp;цветов палитры в&nbsp;один клик (включая 4&nbsp;неона Opera&nbsp;GX):** фиолетовый, синий, бирюзовый, зелёный, оранжевый, красный, розовый, чёрный (графит), а&nbsp;также фирменные **GX&nbsp;Малина**, **GX&nbsp;Вейпор**, **GX&nbsp;Субзеро** и&nbsp;**GX&nbsp;Кислота** — цвет мгновенно синхронизируется между&nbsp;боковой панелью, HUD, курсором, волной клика, рамкой подсветки и&nbsp;бирками Set-of-Mark.
- **Новый логотип «Монограмма CG»** (чистый PNG-генератор без&nbsp;зависимостей: `npm run generate:icons`).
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

*(Опционально для&nbsp;максимальной защиты можно закрепить ID вашего расширения через переменную `CHROME_MCP_EXTENSION_ID` в&nbsp;`env`. Для&nbsp;нескольких браузеров сразу укажите ID через запятую, например `operaId,firefoxUuid`.)*

---

## Установка в&nbsp;Firefox (Manifest V3)

1. Соберите пакет для&nbsp;Firefox:
   ```bash
   npm run build:firefox
   ```
   Готовая папка появится в&nbsp;`dist/firefox/` (также можно упаковать её в&nbsp;`.zip` командой `cd dist/firefox && zip -qr ../clickgravity-firefox-2.2.0.zip .`).
2. **Быстрый тест:** откройте `about:debugging#/runtime/this-firefox` → **Загрузить временное дополнение** → выберите `dist/firefox/manifest.json`.
3. **Постоянная установка в&nbsp;обычный Firefox:** бесплатно подпишите `.zip` на&nbsp;`addons.mozilla.org` в&nbsp;режиме *«Распространять самостоятельно» (unlisted)* и&nbsp;установите полученный `.xpi` (либо используйте **Firefox Developer Edition**).
4. После установки откройте боковую панель **ClickGravity**, нажмите **«Разрешить доступ к&nbsp;сайтам»** (разовое требование MV3 в&nbsp;Firefox), вставьте `Pairing Token` и&nbsp;подключитесь.

---

## English Summary

**ClickGravity v2.1** is a zero-dependency, zero-debugger Manifest V3 browser bridge for MCP clients (Antigravity, Claude Desktop, Cursor, Codex). Forked from [AIFansX/Antigravity-Chrome](https://github.com/AIFansX/Antigravity-Chrome) under the MIT License, it adds:

- Unified **Dynamic Notch / Obsidian Graphite** side panel matching the on-page HUD.
- **4 selectable AI cursor shapes** (`classic`, `halo`, `ghost`, `reticle`) with smooth glide, target highlight ring, and click ripple.
- **12 selectable accent palettes** (`violet`, `blue`, `teal`, `green`, `orange`, `red`, `pink`, `graphite`, plus 4 Opera GX neons `gx_crimson`, `gx_vapor`, `gx_subzero`, `gx_acid`) synced across Side Panel, HUD, cursor, ripple, and Set-of-Mark badges.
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
