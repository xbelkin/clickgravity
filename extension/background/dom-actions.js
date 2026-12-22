/**
 * Structured, self-contained DOM action functions injected via chrome.scripting.executeScript.
 *
 * ClickGravity v2.0 enhancements:
 * - Theme 1 ("Neon Violet") visual AI cursor, target highlight ring, and click ripple.
 * - 3 selectable HUD panel styles: "notch" (A), "instrument" (C), "corner" (D).
 * - Soft Pause / Resume ("Take over") directly from the HUD banner without breaking MCP.
 * - Live workflow step progress bar / LED meter / circular ring.
 * - Set-of-Mark (SoM) temporary badge overlays for annotated screenshots.
 * - Same-origin iframe & open Shadow DOM traversal across snapshot + all actions.
 * - Hidden custom radio/checkbox label proxy detection + non-spam clickable card detection.
 * - elementFromPoint occlusion detection ([occluded] flag in snapshot).
 * - ARIA custom dropdown support (combobox / listbox) in injectedSelect.
 *
 * Security invariants:
 * - ZERO dynamic code evaluation, ZERO arbitrary user script execution.
 * - Each function is strictly parameterized and operates only on structured DOM primitives.
 * - Password field values are NEVER echoed back to the caller (only valueLength + masked: true).
 */

/**
 * Show the ClickGravity HUD overlay, progress indicator, Pause/Resume/Stop controls,
 * and Theme 1 ("Neon Violet") AI cursor layer inside an isolated closed Shadow DOM.
 */
export function injectedShowHud(payload) {
  const HOST_ID = "__chrome_mcp_pilot_hud__";
  const opts = typeof payload === "string" ? { action: payload, lang: "ru" } : payload || {};
  const lang = opts.lang === "ru" ? "ru" : opts.lang === "en" ? "en" : "zh";
  const hudStyle =
    opts.hudStyle === "instrument" || opts.hudStyle === "corner" ? opts.hudStyle : "notch";
  const cursorStyle =
    opts.cursorStyle === "halo" || opts.cursorStyle === "ghost" || opts.cursorStyle === "reticle"
      ? opts.cursorStyle
      : "classic";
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
  const accentColor = Object.prototype.hasOwnProperty.call(PALETTES, opts.accentColor)
    ? opts.accentColor
    : "violet";
  const pal = PALETTES[accentColor];
  const paused = Boolean(opts.paused);
  const progress =
    opts.progress && Number(opts.progress.total) > 0
      ? {
          current: Math.max(1, Math.min(Number(opts.progress.current) || 1, Number(opts.progress.total))),
          total: Number(opts.progress.total),
        }
      : null;

  const L =
    lang === "ru"
      ? {
          active: "Активно",
          paused: "Пауза · управление у тебя",
          pauseBtn: "⏸ Перехватить",
          resumeBtn: "▶ Вернуть AI",
          stopNotch: "■ Esc",
          stopKey: "СТОП",
          pauseKey: "ПАУЗА",
          resumeKey: "СТАРТ",
          stopFull: "■ Стоп (Esc)",
        }
      : lang === "en"
        ? {
            active: "Active",
            paused: "Paused · manual control",
            pauseBtn: "⏸ Pause",
            resumeBtn: "▶ Resume AI",
            stopNotch: "■ Esc",
            stopKey: "STOP",
            pauseKey: "PAUSE",
            resumeKey: "GO",
            stopFull: "■ Stop (Esc)",
          }
        : {
            active: "执行中",
            paused: "已暂停 · 人工接管",
            pauseBtn: "⏸ 接管",
            resumeBtn: "▶ 恢复 AI",
            stopNotch: "■ Esc",
            stopKey: "停止",
            pauseKey: "暂停",
            resumeKey: "继续",
            stopFull: "■ 停止 (Esc)",
          };

  const actionText = paused ? L.paused : String(opts.action || L.active);

  const sendMsg = (type) => {
    try {
      chrome.runtime.sendMessage({ type }).catch(() => {});
    } catch {}
  };

  const triggerAbort = () => {
    sendMsg("HUD_ABORT");
    const currentHost = document.getElementById(HOST_ID);
    if (currentHost) {
      clearTimeout(currentHost.__mcpTimer);
      clearTimeout(currentHost.__mcpRingTimer);
      if (currentHost.__mcpEscHandler) {
        window.removeEventListener("keydown", currentHost.__mcpEscHandler, true);
      }
      currentHost.remove();
    }
  };

  const applyPausedVisual = (host, isPaused) => {
    host.__mcpPaused = isPaused;
    host.__mcpRoot?.classList.toggle("is-paused", isPaused);
    if (isPaused) {
      clearTimeout(host.__mcpTimer);
      host.__mcpActive = true;
      host.style.opacity = "1";
    }
  };

  const updateProgressVisual = (host, prog) => {
    const cur = prog ? prog.current : 0;
    const tot = prog ? prog.total : 0;
    const ratio = tot > 0 ? Math.max(0.08, Math.min(1, cur / tot)) : 1;

    if (host.__mcpStepText) {
      if (tot > 0) {
        const pad = (n) => (n < 10 ? `0${n}` : `${n}`);
        host.__mcpStepText.textContent =
          host.__mcpStyle === "instrument" ? `${pad(cur)}/${pad(tot)}` : `${cur}/${tot}`;
        host.__mcpStepText.style.display = "";
      } else {
        host.__mcpStepText.textContent = "";
        host.__mcpStepText.style.display = "none";
      }
    }

    if (host.__mcpNotchDots) {
      host.__mcpNotchDots.textContent = "";
      if (tot > 0) {
        const dotCount = Math.min(tot, 8);
        const activeIdx = Math.min(dotCount - 1, Math.floor(((cur - 1) / tot) * dotCount));
        for (let i = 0; i < dotCount; i += 1) {
          const d = document.createElement("i");
          if (i < activeIdx) d.className = "done";
          else if (i === activeIdx) d.className = "now";
          host.__mcpNotchDots.appendChild(d);
        }
        host.__mcpNotchDots.style.display = "inline-flex";
      } else {
        host.__mcpNotchDots.style.display = "none";
      }
    }

    if (host.__mcpLeds) {
      const leds = Array.from(host.__mcpLeds.children);
      const lit = tot > 0 ? Math.max(1, Math.round(ratio * leds.length)) : leds.length;
      leds.forEach((led, i) => {
        led.className = i < lit - 1 ? "on" : i === lit - 1 ? "hot" : "";
      });
    }

    if (host.__mcpRingCircle) {
      const circ = 50.26;
      host.__mcpRingCircle.setAttribute("stroke-dashoffset", String((circ * (1 - ratio)).toFixed(2)));
    }
  };

  let host = document.getElementById(HOST_ID);
  if (host && host.__mcpStyle !== hudStyle) {
    clearTimeout(host.__mcpTimer);
    clearTimeout(host.__mcpRingTimer);
    if (host.__mcpEscHandler) {
      window.removeEventListener("keydown", host.__mcpEscHandler, true);
    }
    host.remove();
    host = null;
  }

  if (!host) {
    host = document.createElement("div");
    host.id = HOST_ID;
    host.__mcpStyle = hudStyle;
    host.__mcpCursorPos = { x: Math.round(window.innerWidth * 0.5), y: Math.round(window.innerHeight * 0.35) };
    host.style.cssText =
      "position:fixed;inset:0;z-index:2147483647;pointer-events:none;transition:opacity 240ms ease;opacity:0;";
    const shadow = host.attachShadow({ mode: "closed" });

    const style = document.createElement("style");
    style.textContent = [
      "*{box-sizing:border-box;}",
      "@keyframes cgDotPulse{0%,100%{transform:scale(1);opacity:1;}50%{transform:scale(1.22);opacity:0.72;}}",
      "@keyframes cgRipple{0%{transform:scale(0.3);opacity:0.95;}100%{transform:scale(2.45);opacity:0;}}",
      ".root{position:fixed;inset:0;pointer-events:none;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text','Segoe UI',Roboto,sans-serif;--cg-p1:#8b5cf6;--cg-p2:#34d399;--cg-ring:#8b5cf6;--cg-text:#ffffff;}",
      ".frame{position:fixed;inset:0;pointer-events:none;box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--cg-ring) 74%,transparent),inset 0 0 18px color-mix(in srgb,var(--cg-ring) 20%,transparent);transition:box-shadow 220ms ease;}",
      ".root.is-paused .frame{box-shadow:inset 0 0 0 2px rgba(245,158,11,0.82),inset 0 0 18px rgba(245,158,11,0.2);}",
      ".dot-live{width:7px;height:7px;border-radius:50%;background:var(--cg-ring);box-shadow:0 0 10px var(--cg-ring);flex:none;animation:cgDotPulse 1.8s ease-in-out infinite;}",
      ".root.is-paused .dot-live{background:#f59e0b;box-shadow:0 0 10px #f59e0b;animation:none;}",

      /* Style A: Dynamic Notch */
      ".notch-wrap{position:fixed;top:0;left:0;right:0;display:flex;justify-content:center;pointer-events:none;padding:0 12px;}",
      ".notch{pointer-events:auto;position:relative;display:inline-flex;align-items:center;gap:11px;padding:7px 12px 9px 15px;max-width:100%;" +
        "background:#0d0f16;color:#f3f5fc;border-radius:0 0 16px 16px;border:1px solid color-mix(in srgb,var(--cg-ring) 38%,transparent);border-top:none;" +
        "box-shadow:0 10px 30px rgba(8,10,20,0.38);font-size:12px;white-space:nowrap;}",
      ".notch::before,.notch::after{content:'';position:absolute;top:0;width:12px;height:12px;pointer-events:none;}",
      ".notch::before{left:-12px;background:radial-gradient(circle at 0 100%,transparent 11.5px,#0d0f16 12px);}",
      ".notch::after{right:-12px;background:radial-gradient(circle at 100% 100%,transparent 11.5px,#0d0f16 12px);}",
      ".notch-brand{display:inline-flex;align-items:center;gap:7px;font-weight:650;letter-spacing:-0.01em;}",
      ".notch-dots{display:inline-flex;gap:4px;align-items:center;}",
      ".notch-dots i{width:13px;height:3px;border-radius:99px;background:rgba(255,255,255,0.16);display:block;transition:background 200ms ease;}",
      ".notch-dots i.done{background:var(--cg-ring);}",
      ".notch-dots i.now{background:var(--cg-p2);box-shadow:0 0 8px var(--cg-p2);}",
      ".root.is-paused .notch-dots i.done,.root.is-paused .notch-dots i.now{background:#f59e0b;box-shadow:0 0 8px rgba(245,158,11,0.6);}",
      ".notch-act{color:#a7b0c8;font-weight:500;max-width:210px;overflow:hidden;text-overflow:ellipsis;}",
      ".notch-actions{display:inline-flex;align-items:center;gap:4px;margin-left:2px;}",
      ".ic-btn{border:none;background:rgba(255,255,255,0.08);color:#e4e8f5;height:24px;padding:0 9px;border-radius:7px;" +
        "font:600 11.5px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;cursor:pointer;display:inline-flex;align-items:center;gap:4px;transition:background 140ms ease,color 140ms ease;}",
      ".ic-btn:hover{background:rgba(255,255,255,0.16);}",
      ".ic-btn.danger:hover{background:rgba(244,63,94,0.3);color:#fecdd3;}",
      ".ic-btn.resume{display:none;background:rgba(52,211,153,0.2);color:#a7f3d0;}",
      ".root.is-paused .ic-btn.pause{display:none;}",
      ".root.is-paused .ic-btn.resume{display:inline-flex;}",

      /* Style C: Instrument Strip */
      ".inst-wrap{position:fixed;bottom:14px;left:0;right:0;display:flex;justify-content:center;pointer-events:none;padding:0 12px;}",
      ".inst{pointer-events:auto;display:inline-flex;align-items:center;gap:12px;padding:6px 8px 6px 12px;max-width:100%;" +
        "background:#17181d;color:#f2f3f7;border:1px solid #303342;border-radius:10px;" +
        "box-shadow:0 12px 28px rgba(0,0,0,0.38),inset 0 1px 0 rgba(255,255,255,0.06);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;}",
      ".led-meter{display:inline-flex;gap:3px;align-items:center;}",
      ".led-meter span{width:5px;height:14px;border-radius:2px;background:#2b2e3d;transition:background 180ms ease,box-shadow 180ms ease;}",
      ".led-meter span.on{background:var(--cg-ring);box-shadow:0 0 8px color-mix(in srgb,var(--cg-ring) 65%,transparent);}",
      ".led-meter span.hot{background:var(--cg-p2);box-shadow:0 0 8px color-mix(in srgb,var(--cg-p2) 70%,transparent);}",
      ".root.is-paused .led-meter span.on,.root.is-paused .led-meter span.hot{background:#f59e0b;box-shadow:0 0 8px rgba(245,158,11,0.6);}",
      ".inst-readout{display:flex;flex-direction:column;gap:1px;line-height:1.2;min-width:140px;max-width:240px;}",
      ".inst-top{font-size:10px;color:#8c93aa;letter-spacing:0.06em;text-transform:uppercase;display:flex;gap:5px;}",
      ".inst-val{font-size:12px;color:#f6f7fb;font-family:-apple-system,BlinkMacSystemFont,sans-serif;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".inst-keys{display:inline-flex;gap:5px;}",
      ".key-btn{border:1px solid #383c4e;border-bottom-width:2.5px;background:#222530;color:#eef1fa;padding:6px 10px;border-radius:7px;" +
        "font:700 11px/1 ui-monospace,SFMono-Regular,Menlo,monospace;cursor:pointer;letter-spacing:0.02em;transition:transform 80ms ease;}",
      ".key-btn:active{transform:translateY(1px);border-bottom-width:1.5px;}",
      ".key-btn.red{background:#361d26;border-color:#692c3e;color:#ffc2cc;}",
      ".key-btn.green{display:none;background:#19362d;border-color:#2b6b57;color:#a7f3d0;}",
      ".root.is-paused .key-btn.pause{display:none;}",
      ".root.is-paused .key-btn.green{display:inline-block;}",

      /* Style D: Corner Telemetry Card */
      ".corner{pointer-events:auto;position:fixed;right:16px;bottom:16px;width:258px;" +
        "background:rgba(18,20,30,0.93);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);" +
        "color:#f1f4fc;border:1px solid color-mix(in srgb,var(--cg-ring) 34%,transparent);border-radius:14px;padding:12px 13px;" +
        "box-shadow:0 14px 34px rgba(0,0,0,0.36);font-size:12px;}",
      ".corner-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;}",
      ".corner-brand{display:inline-flex;align-items:center;gap:7px;font-weight:700;font-size:12.5px;}",
      ".corner-right{display:inline-flex;align-items:center;gap:6px;}",
      ".corner-step{font-size:11px;color:var(--cg-ring);font-weight:700;font-variant-numeric:tabular-nums;}",
      ".root.is-paused .corner-step{color:#fbbf24;}",
      ".ring-wrap{width:20px;height:20px;display:inline-flex;align-items:center;justify-content:center;}",
      ".ring-wrap svg{transform:rotate(-90deg);}",
      ".ring-fg{stroke:var(--cg-ring);}",
      ".root.is-paused .ring-fg{stroke:#f59e0b;}",
      ".corner-act{color:#b7c0d8;font-size:12px;margin-bottom:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".corner-btns{display:grid;grid-template-columns:1fr 1fr;gap:6px;}",
      ".cbtn{border:1px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.06);color:#eef1fa;padding:6px 8px;border-radius:8px;font-size:11.5px;font-weight:600;cursor:pointer;}",
      ".cbtn:hover{background:rgba(255,255,255,0.13);}",
      ".cbtn.stop{color:#fda4af;}",
      ".cbtn.stop:hover{background:rgba(244,63,94,0.22);border-color:rgba(244,63,94,0.4);}",
      ".cbtn.resume{display:none;background:rgba(52,211,153,0.18);border-color:rgba(52,211,153,0.45);color:#a7f3d0;}",
      ".root.is-paused .cbtn.pause{display:none;}",
      ".root.is-paused .cbtn.resume{display:inline-block;}",

      /* Dynamic AI Cursor + Target Ring + Click Ripple */
      ".target-ring{position:fixed;border-radius:10px;border:2px solid var(--cg-ring);box-shadow:0 0 0 4px color-mix(in srgb,var(--cg-ring) 22%,transparent),0 0 16px color-mix(in srgb,var(--cg-ring) 28%,transparent);pointer-events:none;opacity:0;" +
        "transition:left 220ms cubic-bezier(0.22,1,0.36,1),top 220ms cubic-bezier(0.22,1,0.36,1),width 220ms cubic-bezier(0.22,1,0.36,1),height 220ms cubic-bezier(0.22,1,0.36,1),opacity 200ms ease,border-color 180ms ease,box-shadow 180ms ease;}",
      ".target-ring.is-type{border-color:var(--cg-p2);box-shadow:0 0 0 4px color-mix(in srgb,var(--cg-p2) 22%,transparent);}",
      ".target-ring.show{opacity:1;}",
      ".ai-cursor{position:fixed;left:0;top:0;display:flex;align-items:flex-start;pointer-events:none;opacity:0;will-change:transform;" +
        "transition:transform 260ms cubic-bezier(0.22,1,0.36,1),opacity 200ms ease;}",
      ".ai-cursor.show{opacity:1;}",
      ".root.is-paused .ai-cursor{opacity:0.28;}",
      ".cursor-gfx{display:flex;align-items:flex-start;transform-origin:top left;transition:transform 110ms ease;filter:drop-shadow(0 4px 10px rgba(0,0,0,0.34));}",
      ".ai-cursor[data-shape='reticle'] .cursor-gfx{margin-left:-16px;margin-top:-16px;transform-origin:center center;}",
      ".ai-cursor[data-shape='classic'] .cursor-gfx,.ai-cursor[data-shape='halo'] .cursor-gfx,.ai-cursor[data-shape='ghost'] .cursor-gfx{margin-left:-3px;margin-top:-3px;}",
      ".ai-cursor.clicking .cursor-gfx{transform:scale(0.84);}",
      ".ai-cursor[data-shape='reticle'].clicking .cursor-gfx{transform:scale(0.76);}",
      ".cursor-tag{margin-left:-4px;margin-top:16px;padding:2px 6px;border-radius:6px;background:var(--cg-p1);color:var(--cg-text);border:1px solid rgba(255,255,255,0.22);font:700 10px/1.2 -apple-system,BlinkMacSystemFont,sans-serif;letter-spacing:0.03em;box-shadow:0 3px 10px rgba(0,0,0,0.25);}",
      ".ripple{position:fixed;width:32px;height:32px;margin-left:-16px;margin-top:-16px;border-radius:50%;border:2.5px solid var(--cg-ring);background:color-mix(in srgb,var(--cg-ring) 22%,transparent);box-shadow:0 0 16px color-mix(in srgb,var(--cg-ring) 52%,transparent);pointer-events:none;animation:cgRipple 520ms cubic-bezier(0.16,1,0.3,1) forwards;}",
      "@media(prefers-reduced-motion:reduce){.dot-live,.ripple{animation:none;}.ai-cursor,.target-ring{transition:none;}}",
    ].join("");

    const root = document.createElement("div");
    root.className = "root";

    const frame = document.createElement("div");
    frame.className = "frame";

    const targetRing = document.createElement("div");
    targetRing.className = "target-ring";

    const svgNS = "http://www.w3.org/2000/svg";
    const aiCursor = document.createElement("div");
    aiCursor.className = "ai-cursor";
    const cursorGfx = document.createElement("div");
    cursorGfx.className = "cursor-gfx";
    aiCursor.appendChild(cursorGfx);

    const buildCursorGfx = (shape) => {
      cursorGfx.textContent = "";
      aiCursor.setAttribute("data-shape", shape);
      const svg = document.createElementNS(svgNS, "svg");
      if (shape === "reticle") {
        svg.setAttribute("width", "32");
        svg.setAttribute("height", "32");
        svg.setAttribute("viewBox", "0 0 32 32");
        svg.setAttribute("fill", "none");
        svg.style.filter = "drop-shadow(0 0 8px var(--cg-ring))";
        const p = document.createElementNS(svgNS, "path");
        p.setAttribute("d", "M5 11V6h5M22 6h5v5M27 21v5h-5M10 26H5v-5");
        p.setAttribute("stroke", "var(--cg-ring)");
        p.setAttribute("stroke-width", "2.4");
        p.setAttribute("stroke-linecap", "round");
        p.setAttribute("stroke-linejoin", "round");
        const c = document.createElementNS(svgNS, "circle");
        c.setAttribute("cx", "16");
        c.setAttribute("cy", "16");
        c.setAttribute("r", "2.6");
        c.setAttribute("fill", "var(--cg-p2)");
        svg.append(p, c);
        cursorGfx.appendChild(svg);
        return;
      }

      svg.setAttribute("width", shape === "classic" ? "24" : "26");
      svg.setAttribute("height", shape === "classic" ? "24" : "26");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("fill", "none");
      const p = document.createElementNS(svgNS, "path");
      p.setAttribute("d", "M4.2 3.2L19.6 10.7L12.7 12.9L9.8 19.8L4.2 3.2Z");
      p.setAttribute("stroke-linejoin", "round");
      if (shape === "halo") {
        svg.style.filter = "drop-shadow(0 0 6px var(--cg-ring)) drop-shadow(0 0 12px var(--cg-ring))";
        p.setAttribute("fill", "#ffffff");
        p.setAttribute("stroke", "var(--cg-ring)");
        p.setAttribute("stroke-width", "1.9");
        svg.appendChild(p);
        cursorGfx.appendChild(svg);
      } else if (shape === "ghost") {
        svg.style.filter = "drop-shadow(0 0 7px var(--cg-ring))";
        p.setAttribute("fill", "color-mix(in srgb, var(--cg-ring) 18%, transparent)");
        p.setAttribute("stroke", "var(--cg-ring)");
        p.setAttribute("stroke-width", "2.1");
        svg.appendChild(p);
        cursorGfx.appendChild(svg);
      } else {
        p.setAttribute("fill", "var(--cg-p1)");
        p.setAttribute("stroke", "#ffffff");
        p.setAttribute("stroke-width", "1.8");
        svg.appendChild(p);
        const tag = document.createElement("span");
        tag.className = "cursor-tag";
        tag.textContent = "AI";
        cursorGfx.append(svg, tag);
      }
    };
    host.__mcpBuildCursor = buildCursorGfx;

    const makeBtn = (cls, handler) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = cls;
      b.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        handler();
      });
      return b;
    };

    const onPause = () => {
      applyPausedVisual(host, true);
      if (host.__mcpAction) host.__mcpAction.textContent = host.__mcpLabels?.paused || "Paused";
      sendMsg("HUD_PAUSE");
    };
    const onResume = () => {
      applyPausedVisual(host, false);
      if (host.__mcpAction) host.__mcpAction.textContent = host.__mcpLastAction || host.__mcpLabels?.active || "Active";
      clearTimeout(host.__mcpTimer);
      host.__mcpTimer = setTimeout(() => {
        host.__mcpActive = false;
        host.style.opacity = "0";
      }, 4500);
      sendMsg("HUD_RESUME");
    };

    let pauseBtn;
    let resumeBtn;
    let stopBtn;
    let actEl;
    let stepTextEl = null;
    let notchDotsEl = null;
    let ledsEl = null;
    let ringCircleEl = null;
    let panelWrap;

    if (hudStyle === "instrument") {
      panelWrap = document.createElement("div");
      panelWrap.className = "inst-wrap";
      const inst = document.createElement("div");
      inst.className = "inst";

      ledsEl = document.createElement("div");
      ledsEl.className = "led-meter";
      for (let i = 0; i < 6; i += 1) {
        ledsEl.appendChild(document.createElement("span"));
      }

      const readout = document.createElement("div");
      readout.className = "inst-readout";
      const top = document.createElement("span");
      top.className = "inst-top";
      const brandTxt = document.createElement("span");
      brandTxt.textContent = "CLICKGRAVITY";
      stepTextEl = document.createElement("span");
      top.append(brandTxt, stepTextEl);
      actEl = document.createElement("span");
      actEl.className = "inst-val";
      readout.append(top, actEl);

      const keys = document.createElement("div");
      keys.className = "inst-keys";
      pauseBtn = makeBtn("key-btn pause", onPause);
      resumeBtn = makeBtn("key-btn green", onResume);
      stopBtn = makeBtn("key-btn red", triggerAbort);
      keys.append(pauseBtn, resumeBtn, stopBtn);

      inst.append(ledsEl, readout, keys);
      panelWrap.appendChild(inst);
    } else if (hudStyle === "corner") {
      panelWrap = document.createElement("div");
      panelWrap.className = "corner";

      const top = document.createElement("div");
      top.className = "corner-top";
      const brand = document.createElement("span");
      brand.className = "corner-brand";
      const dot = document.createElement("span");
      dot.className = "dot-live";
      const brandName = document.createElement("span");
      brandName.textContent = "ClickGravity";
      brand.append(dot, brandName);

      const right = document.createElement("span");
      right.className = "corner-right";
      stepTextEl = document.createElement("span");
      stepTextEl.className = "corner-step";
      const ringWrap = document.createElement("span");
      ringWrap.className = "ring-wrap";
      const ringSvg = document.createElementNS(svgNS, "svg");
      ringSvg.setAttribute("width", "20");
      ringSvg.setAttribute("height", "20");
      ringSvg.setAttribute("viewBox", "0 0 20 20");
      const bgCircle = document.createElementNS(svgNS, "circle");
      bgCircle.setAttribute("cx", "10");
      bgCircle.setAttribute("cy", "10");
      bgCircle.setAttribute("r", "8");
      bgCircle.setAttribute("fill", "none");
      bgCircle.setAttribute("stroke", "rgba(255,255,255,0.14)");
      bgCircle.setAttribute("stroke-width", "2.4");
      ringCircleEl = document.createElementNS(svgNS, "circle");
      ringCircleEl.setAttribute("class", "ring-fg");
      ringCircleEl.setAttribute("cx", "10");
      ringCircleEl.setAttribute("cy", "10");
      ringCircleEl.setAttribute("r", "8");
      ringCircleEl.setAttribute("fill", "none");
      ringCircleEl.setAttribute("stroke", "#a78bfa");
      ringCircleEl.setAttribute("stroke-width", "2.4");
      ringCircleEl.setAttribute("stroke-linecap", "round");
      ringCircleEl.setAttribute("stroke-dasharray", "50.26");
      ringCircleEl.setAttribute("stroke-dashoffset", "0");
      ringSvg.append(bgCircle, ringCircleEl);
      ringWrap.appendChild(ringSvg);
      right.append(stepTextEl, ringWrap);
      top.append(brand, right);

      actEl = document.createElement("div");
      actEl.className = "corner-act";

      const btns = document.createElement("div");
      btns.className = "corner-btns";
      pauseBtn = makeBtn("cbtn pause", onPause);
      resumeBtn = makeBtn("cbtn resume", onResume);
      stopBtn = makeBtn("cbtn stop", triggerAbort);
      btns.append(pauseBtn, resumeBtn, stopBtn);

      panelWrap.append(top, actEl, btns);
    } else {
      // Style A: Dynamic Notch
      panelWrap = document.createElement("div");
      panelWrap.className = "notch-wrap";
      const notch = document.createElement("div");
      notch.className = "notch";

      const brand = document.createElement("span");
      brand.className = "notch-brand";
      const dot = document.createElement("span");
      dot.className = "dot-live";
      const brandName = document.createElement("span");
      brandName.textContent = "ClickGravity";
      brand.append(dot, brandName);

      notchDotsEl = document.createElement("span");
      notchDotsEl.className = "notch-dots";

      actEl = document.createElement("span");
      actEl.className = "notch-act";

      const actions = document.createElement("span");
      actions.className = "notch-actions";
      pauseBtn = makeBtn("ic-btn pause", onPause);
      resumeBtn = makeBtn("ic-btn resume", onResume);
      stopBtn = makeBtn("ic-btn danger", triggerAbort);
      actions.append(pauseBtn, resumeBtn, stopBtn);

      notch.append(brand, notchDotsEl, actEl, actions);
      panelWrap.appendChild(notch);
    }

    root.append(frame, targetRing, aiCursor, panelWrap);
    shadow.append(style, root);

    const escHandler = (ev) => {
      if (ev.isTrusted && ev.key === "Escape" && host.__mcpActive && !host.__mcpPaused) {
        triggerAbort();
      }
    };
    window.addEventListener("keydown", escHandler, true);

    host.__mcpRoot = root;
    host.__mcpAction = actEl;
    host.__mcpPauseBtn = pauseBtn;
    host.__mcpResumeBtn = resumeBtn;
    host.__mcpStopBtn = stopBtn;
    host.__mcpStepText = stepTextEl;
    host.__mcpNotchDots = notchDotsEl;
    host.__mcpLeds = ledsEl;
    host.__mcpRingCircle = ringCircleEl;
    host.__mcpCursor = aiCursor;
    host.__mcpTargetRing = targetRing;
    host.__mcpEscHandler = escHandler;

    host.__mcpSetPaused = (isPaused) => {
      applyPausedVisual(host, Boolean(isPaused));
      if (host.__mcpAction) {
        host.__mcpAction.textContent = isPaused
          ? host.__mcpLabels?.paused || "Paused"
          : host.__mcpLastAction || host.__mcpLabels?.active || "Active";
      }
      if (!isPaused) {
        clearTimeout(host.__mcpTimer);
        host.__mcpTimer = setTimeout(() => {
          host.__mcpActive = false;
          host.style.opacity = "0";
        }, 5000);
      }
    };

    host.__mcpShowPointer = ({ x, y, kind = "click", rect = null } = {}) => {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      host.__mcpActive = true;
      host.style.opacity = "1";
      const cx = Math.max(8, Math.min(window.innerWidth - 8, Math.round(x)));
      const cy = Math.max(8, Math.min(window.innerHeight - 8, Math.round(y)));
      host.__mcpCursorPos = { x: cx, y: cy };
      aiCursor.classList.add("show");
      aiCursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;

      if (rect && rect.width > 0 && rect.height > 0) {
        targetRing.classList.toggle("is-type", kind === "type");
        targetRing.style.left = `${Math.round(rect.left - 4)}px`;
        targetRing.style.top = `${Math.round(rect.top - 4)}px`;
        targetRing.style.width = `${Math.round(rect.width + 8)}px`;
        targetRing.style.height = `${Math.round(rect.height + 8)}px`;
        targetRing.classList.add("show");
        clearTimeout(host.__mcpRingTimer);
        host.__mcpRingTimer = setTimeout(() => {
          targetRing.classList.remove("show");
        }, 900);
      }

      if (kind === "click") {
        aiCursor.classList.add("clicking");
        const rip = document.createElement("div");
        rip.className = "ripple";
        rip.style.left = `${cx}px`;
        rip.style.top = `${cy}px`;
        root.appendChild(rip);
        setTimeout(() => aiCursor.classList.remove("clicking"), 140);
        setTimeout(() => rip.remove(), 560);
      }

      if (!host.__mcpPaused) {
        clearTimeout(host.__mcpTimer);
        host.__mcpTimer = setTimeout(() => {
          host.__mcpActive = false;
          host.style.opacity = "0";
        }, 5500);
      }
    };

    (document.documentElement || document.body)?.appendChild(host);
  }

  host.__mcpLabels = L;
  if (host.__mcpRoot) {
    host.__mcpRoot.style.setProperty("--cg-p1", pal.p1);
    host.__mcpRoot.style.setProperty("--cg-p2", pal.p2);
    host.__mcpRoot.style.setProperty("--cg-ring", pal.ring);
    host.__mcpRoot.style.setProperty("--cg-text", pal.text);
  }
  if (host.__mcpCursorShape !== cursorStyle && host.__mcpBuildCursor) {
    host.__mcpCursorShape = cursorStyle;
    host.__mcpBuildCursor(cursorStyle);
  }
  if (!paused) {
    host.__mcpLastAction = String(opts.action || L.active);
  }
  if (host.__mcpAction) host.__mcpAction.textContent = actionText;
  if (host.__mcpPauseBtn) {
    host.__mcpPauseBtn.textContent = hudStyle === "instrument" ? L.pauseKey : L.pauseBtn;
  }
  if (host.__mcpResumeBtn) {
    host.__mcpResumeBtn.textContent = hudStyle === "instrument" ? L.resumeKey : L.resumeBtn;
  }
  if (host.__mcpStopBtn) {
    host.__mcpStopBtn.textContent =
      hudStyle === "instrument" ? L.stopKey : hudStyle === "corner" ? L.stopFull : L.stopNotch;
  }

  updateProgressVisual(host, progress);
  applyPausedVisual(host, paused);

  host.__mcpActive = true;
  host.style.opacity = "1";
  if (!paused) {
    clearTimeout(host.__mcpTimer);
    host.__mcpTimer = setTimeout(() => {
      host.__mcpActive = false;
      host.style.opacity = "0";
    }, 5500);
  }
}

/**
 * Immediately remove the ClickGravity HUD overlay and any Set-of-Mark badges.
 */
export function injectedClearHud() {
  const host = document.getElementById("__chrome_mcp_pilot_hud__");
  if (host) {
    clearTimeout(host.__mcpTimer);
    clearTimeout(host.__mcpRingTimer);
    host.__mcpActive = false;
    if (host.__mcpEscHandler) {
      window.removeEventListener("keydown", host.__mcpEscHandler, true);
    }
    host.remove();
  }
  const som = document.getElementById("__chrome_mcp_pilot_som__");
  if (som) som.remove();
}

/**
 * Overlay temporary Set-of-Mark [e1], [e2] badges on visible interactive elements
 * across document, open Shadow DOM, and same-origin iframes (closed Shadow DOM overlay).
 */
export function injectedSetOfMarkShow(options) {
  const SOM_ID = "__chrome_mcp_pilot_som__";
  const old = document.getElementById(SOM_ID);
  if (old) old.remove();

  const PALETTES = {
    violet:   { p1: "#8b5cf6", text: "#ffffff" },
    blue:     { p1: "#3b82f6", text: "#ffffff" },
    teal:     { p1: "#14b8a6", text: "#042522" },
    green:    { p1: "#22c55e", text: "#052e16" },
    orange:   { p1: "#f97316", text: "#2a1203" },
    red:      { p1: "#ef4444", text: "#ffffff" },
    pink:       { p1: "#ec4899", text: "#ffffff" },
    graphite:   { p1: "#27272a", text: "#ffffff" },
    gx_crimson: { p1: "#fa1e4e", text: "#ffffff" },
    gx_vapor:   { p1: "#a855f7", text: "#ffffff" },
    gx_subzero: { p1: "#00f0ff", text: "#031d26" },
    gx_acid:    { p1: "#b8ff00", text: "#142100" },
  };
  const pal = Object.prototype.hasOwnProperty.call(PALETTES, options?.accentColor)
    ? PALETTES[options.accentColor]
    : PALETTES.violet;

  const vw = window.innerWidth || document.documentElement.clientWidth || 1280;
  const vh = window.innerHeight || document.documentElement.clientHeight || 800;

  const host = document.createElement("div");
  host.id = SOM_ID;
  host.style.cssText = "position:fixed;inset:0;z-index:2147483646;pointer-events:none;";
  const shadow = host.attachShadow({ mode: "closed" });

  const style = document.createElement("style");
  style.textContent =
    `.som-badge{position:fixed;padding:1.5px 5px;border-radius:5px;font:800 10.5px/1.15 ui-monospace,SFMono-Regular,Menlo,monospace;` +
    `color:${pal.text};background:${pal.p1};border:1.5px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.34);transform:translate(-30%,-42%);}`;
  shadow.appendChild(style);

  const placed = [];
  let count = 0;
  let totalRefs = 0;

  const isHiddenCheckable = (node, s, r) => {
    if (!s || s.display === "none" || s.visibility === "hidden" || parseFloat(s.opacity) === 0) return true;
    if (r.width <= 0 || r.height <= 0) return true;
    if (node.tagName.toLowerCase() === "input") {
      const t = (node.getAttribute("type") || "").toLowerCase();
      if (
        (t === "radio" || t === "checkbox") &&
        (r.width <= 1 ||
          r.height <= 1 ||
          s.clip === "rect(0px, 0px, 0px, 0px)" ||
          s.clipPath === "inset(50%)")
      ) {
        return true;
      }
    }
    return false;
  };

  const findVisibleProxy = (el) => {
    const win = el.ownerDocument?.defaultView || window;
    const isProxyVisible = (cand) => {
      if (!cand) return false;
      const cs = win.getComputedStyle(cand);
      if (!cs || cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) return false;
      const cr = cand.getBoundingClientRect();
      return cr.width > 0 && cr.height > 0;
    };
    const tag = el.tagName.toLowerCase();
    if (tag === "input") {
      const t = (el.getAttribute("type") || "").toLowerCase();
      if (t === "radio" || t === "checkbox") {
        if (el.labels) {
          for (const lbl of el.labels) {
            if (isProxyVisible(lbl)) return lbl;
          }
        }
        if (el.id) {
          const rootNode = typeof el.getRootNode === "function" ? el.getRootNode() : el.ownerDocument;
          const lbl = rootNode?.querySelector?.(`label[for="${CSS.escape(el.id)}"]`);
          if (isProxyVisible(lbl)) return lbl;
        }
        const parentLbl = el.closest("label");
        if (isProxyVisible(parentLbl)) return parentLbl;
        if (isProxyVisible(el.parentElement)) return el.parentElement;
      }
    }
    return isProxyVisible(el) ? el : null;
  };

  const scan = (root, offsetX, offsetY) => {
    let nodes = [];
    try {
      nodes = root.querySelectorAll("[data-mcp-pilot-ref]");
    } catch {
      return;
    }
    for (const el of nodes) {
      const ref = el.getAttribute("data-mcp-pilot-ref");
      if (!ref) continue;
      totalRefs += 1;
      const win = el.ownerDocument?.defaultView || window;
      let target = el;
      const s = win.getComputedStyle(el);
      let r = el.getBoundingClientRect();
      if (isHiddenCheckable(el, s, r)) {
        const proxy = findVisibleProxy(el);
        if (!proxy) continue;
        target = proxy;
        r = target.getBoundingClientRect();
      }
      const x = r.left + offsetX;
      const y = r.top + offsetY;
      if (r.width <= 0 || r.height <= 0) continue;
      if (x + r.width < 0 || x > vw || y + r.height < 0 || y > vh) continue;

      const bx = Math.max(8, Math.min(vw - 26, Math.round(x)));
      const by = Math.max(8, Math.min(vh - 14, Math.round(y)));
      if (placed.some((p) => Math.abs(p.x - bx) < 14 && Math.abs(p.y - by) < 14)) continue;
      placed.push({ x: bx, y: by });

      const badge = document.createElement("div");
      badge.className = "som-badge";
      badge.textContent = ref;
      badge.style.left = `${bx}px`;
      badge.style.top = `${by}px`;
      shadow.appendChild(badge);
      count += 1;
    }

    let all = [];
    try {
      all = root.querySelectorAll("*");
    } catch {
      return;
    }
    for (const el of all) {
      if (el.shadowRoot) scan(el.shadowRoot, offsetX, offsetY);
      if (el.tagName === "IFRAME") {
        try {
          const idoc = el.contentDocument;
          if (idoc) {
            const win = el.ownerDocument?.defaultView || window;
            const style = win.getComputedStyle(el);
            const ir = el.getBoundingClientRect();
            if (style && style.display !== "none" && style.visibility !== "hidden" && ir.width > 0 && ir.height > 0) {
              scan(idoc, offsetX + ir.left, offsetY + ir.top);
            }
          }
        } catch {}
      }
    }
  };

  scan(document, 0, 0);
  (document.documentElement || document.body)?.appendChild(host);
  return { ok: true, count, totalRefs };
}

/**
 * Remove the temporary Set-of-Mark badge overlay.
 */
export function injectedSetOfMarkHide() {
  const som = document.getElementById("__chrome_mcp_pilot_som__");
  if (som) som.remove();
  return { ok: true };
}

/**
 * Capture a lightweight interactive DOM & accessibility snapshot.
 * Tags every interactive element with data-mcp-pilot-ref="eN"
 * (supports open Shadow DOM, same-origin iframes, hidden custom radios/checkboxes,
 * non-spam clickable cards, and elementFromPoint occlusion checks).
 */
export function injectedSnapshot(options) {
  const maxElements = Math.min(Math.max(Number(options?.maxElements) || 150, 10), 500);
  const filterText = String(options?.filterText || "").trim().toLowerCase();
  const includeViewportOnly = Boolean(options?.includeViewportOnly);
  const scopedSelector = String(options?.selector || "").trim();
  const compact = Boolean(options?.compact);

  const scopeRoot = scopedSelector ? document.querySelector(scopedSelector) : document;
  if (scopedSelector && !scopeRoot) {
    throw new Error(`Snapshot container selector not found: ${scopedSelector}`);
  }

  const INTERACTIVE_SELECTOR = [
    "a[href]",
    "button",
    "input",
    "textarea",
    "select",
    "summary",
    "[role='button']",
    "[role='link']",
    "[role='textbox']",
    "[role='searchbox']",
    "[role='checkbox']",
    "[role='radio']",
    "[role='switch']",
    "[role='tab']",
    "[role='menuitem']",
    "[role='combobox']",
    "[role='option']",
    "[contenteditable='true']",
    "[contenteditable='']",
    "[tabindex]:not([tabindex='-1'])",
  ].join(",");

  const vw = window.innerWidth || document.documentElement.clientWidth || 1280;
  const vh = window.innerHeight || document.documentElement.clientHeight || 800;

  const getWin = (node) => node?.ownerDocument?.defaultView || window;

  // Clear previous ref tags cleanly across document, open Shadow DOM, and same-origin iframes
  const clearOldRefs = (root) => {
    let tagged = [];
    try {
      tagged = root.querySelectorAll("[data-mcp-pilot-ref]");
    } catch {
      return;
    }
    for (const el of tagged) {
      el.removeAttribute("data-mcp-pilot-ref");
    }
    let all = [];
    try {
      all = root.querySelectorAll("*");
    } catch {
      return;
    }
    for (const el of all) {
      if (el.shadowRoot) clearOldRefs(el.shadowRoot);
      if (el.tagName === "IFRAME") {
        try {
          if (el.contentDocument) clearOldRefs(el.contentDocument);
        } catch {}
      }
    }
  };
  clearOldRefs(document);

  const isVisible = (el, offsetX = 0, offsetY = 0) => {
    const win = getWin(el);
    const style = win.getComputedStyle(el);
    if (!style || style.display === "none" || style.visibility === "hidden" || parseFloat(style.opacity) === 0) {
      return false;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    if (el.tagName.toLowerCase() === "input") {
      const type = (el.getAttribute("type") || "").toLowerCase();
      if (
        (type === "radio" || type === "checkbox") &&
        (rect.width <= 1 ||
          rect.height <= 1 ||
          style.clip === "rect(0px, 0px, 0px, 0px)" ||
          style.clipPath === "inset(50%)")
      ) {
        return false;
      }
    }
    if (includeViewportOnly) {
      const left = rect.left + offsetX;
      const top = rect.top + offsetY;
      if (top + rect.height < 0 || top > vh || left + rect.width < 0 || left > vw) return false;
    }
    return true;
  };

  // Detect visible label/wrapper proxies for visually hidden custom radio/checkbox controls (Tailwind sr-only, MUI, Next.js)
  const findVisibleControlProxy = (el, offsetX, offsetY) => {
    const tag = el.tagName.toLowerCase();
    if (tag !== "input") return null;
    const type = (el.getAttribute("type") || "").toLowerCase();
    if (type !== "radio" && type !== "checkbox") return null;

    if (el.labels && el.labels.length > 0) {
      for (const lbl of el.labels) {
        if (isVisible(lbl, offsetX, offsetY)) return lbl;
      }
    }
    if (el.id) {
      const rootNode = typeof el.getRootNode === "function" ? el.getRootNode() : el.ownerDocument || document;
      const explicitLabel = rootNode.querySelector?.(`label[for="${CSS.escape(el.id)}"]`);
      if (explicitLabel && isVisible(explicitLabel, offsetX, offsetY)) return explicitLabel;
    }
    const parentLabel = el.closest("label");
    if (parentLabel && isVisible(parentLabel, offsetX, offsetY)) return parentLabel;

    const win = getWin(el);
    const style = win.getComputedStyle(el);
    const parent = el.parentElement;
    if (parent && style && style.display !== "none" && style.visibility !== "hidden" && isVisible(parent, offsetX, offsetY)) {
      const pRect = parent.getBoundingClientRect();
      if (pRect.width > 0 && pRect.height > 0 && pRect.width <= 800 && pRect.height <= 240) {
        return parent;
      }
    }
    return null;
  };

  const getAccessibleName = (el) => {
    const doc = el.ownerDocument || document;
    const ariaLabel = el.getAttribute("aria-label");
    if (ariaLabel && ariaLabel.trim()) return ariaLabel.trim();

    const labelledBy = el.getAttribute("aria-labelledby");
    if (labelledBy) {
      const joined = labelledBy
        .split(/\s+/)
        .map((id) => doc.getElementById(id)?.innerText?.trim() || "")
        .filter(Boolean)
        .join(" ");
      if (joined) return joined;
    }

    if (el.id) {
      const explicitLabel = doc.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (explicitLabel?.innerText?.trim()) return explicitLabel.innerText.trim();
    }

    const parentLabel = el.closest("label");
    if (parentLabel?.innerText?.trim()) {
      return parentLabel.innerText.trim().slice(0, 120);
    }

    const placeholder = el.getAttribute("placeholder");
    if (placeholder && placeholder.trim()) return placeholder.trim();

    const title = el.getAttribute("title");
    if (title && title.trim()) return title.trim();

    const alt = el.getAttribute("alt") || el.querySelector("img[alt]")?.getAttribute("alt");
    if (alt && alt.trim()) return alt.trim();

    const inner = (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
    if (inner) return inner.slice(0, 120);

    const nameAttr = el.getAttribute("name");
    if (nameAttr) return nameAttr;

    return "";
  };

  const isOccluded = (targetEl) => {
    const doc = targetEl.ownerDocument || document;
    const win = doc.defaultView || window;
    const r = targetEl.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    const fvw = win.innerWidth || doc.documentElement.clientWidth || vw;
    const fvh = win.innerHeight || doc.documentElement.clientHeight || vh;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    if (cx < 0 || cx > fvw || cy < 0 || cy > fvh) return false;
    let topEl = doc.elementFromPoint?.(cx, cy);
    const seenRoots = new Set();
    while (topEl) {
      if (topEl.id === "__chrome_mcp_pilot_hud__" || topEl.id === "__chrome_mcp_pilot_som__") return false;
      if (topEl === targetEl || targetEl.contains(topEl) || topEl.contains(targetEl)) return false;
      const sr = topEl.shadowRoot;
      if (!sr || seenRoots.has(sr) || typeof sr.elementFromPoint !== "function") break;
      seenRoots.add(sr);
      const deeper = sr.elementFromPoint(cx, cy);
      if (!deeper || deeper === topEl) break;
      topEl = deeper;
    }
    return Boolean(topEl);
  };

  const collected = [];
  const seen = new Set();
  const coveredControlIds = new Set();
  let seq = 0;

  const pushElement = (el, rectSource, offsetX, offsetY, { forcedRole = "", inIframe = false, visualProxy = null } = {}) => {
    const tag = el.tagName.toLowerCase();
    const inputType = tag === "input" ? (el.getAttribute("type") || "text").toLowerCase() : "";
    const role = forcedRole || el.getAttribute("role") || (tag === "a" ? "link" : tag === "button" ? "button" : tag);
    let name = getAccessibleName(el).slice(0, 120);
    if (!name && visualProxy) {
      name = (visualProxy.innerText || visualProxy.textContent || "").replace(/\s+/g, " ").trim().slice(0, 120);
    }
    if (!name && (inputType === "radio" || inputType === "checkbox")) {
      name = (el.getAttribute("value") || "").trim().slice(0, 120);
    }
    const placeholder = (el.getAttribute("placeholder") || "").slice(0, 80);

    if (filterText) {
      const hay = `${role} ${inputType} ${name} ${placeholder} ${el.getAttribute("name") || ""}`.toLowerCase();
      if (!hay.includes(filterText)) return;
    }

    seq += 1;
    const ref = `e${seq}`;
    el.setAttribute("data-mcp-pilot-ref", ref);
    if (el.id) coveredControlIds.add(el.id);

    const rect = rectSource.getBoundingClientRect();
    const item = {
      ref,
      tag,
      role,
      name,
      rect: {
        x: Math.round(rect.left + offsetX),
        y: Math.round(rect.top + offsetY),
        w: Math.round(rect.width),
        h: Math.round(rect.height),
      },
    };

    if (inIframe) item.inIframe = true;
    if (inputType) item.type = inputType;
    if (placeholder && placeholder !== name) item.placeholder = placeholder;
    if (el.disabled || el.getAttribute("aria-disabled") === "true") item.disabled = true;
    if (isOccluded(rectSource)) item.occluded = true;

    if (tag === "a" && el.getAttribute("href")) {
      item.href = String(el.href || el.getAttribute("href")).slice(0, 200);
    }

    if (tag === "input") {
      if (inputType === "checkbox" || inputType === "radio") {
        item.checked = Boolean(el.checked);
      } else if (inputType === "password") {
        // SECURITY: never read back password plaintexts into LLM context
        item.masked = true;
        item.valueLength = (el.value || "").length;
      } else if (el.value) {
        item.value = String(el.value).slice(0, 120);
      }
    } else if (tag === "textarea" && el.value) {
      item.value = String(el.value).slice(0, 120);
    } else if (tag === "select") {
      item.value = el.value;
      item.options = Array.from(el.options || [])
        .slice(0, 25)
        .map((o) => ({ value: o.value, label: (o.textContent || "").trim().slice(0, 60), selected: o.selected }));
    } else if (el.isContentEditable) {
      item.contentEditable = true;
      const txt = (el.innerText || "").trim();
      if (txt) item.value = txt.slice(0, 120);
    }

    collected.push(item);
  };

  const visitRoot = (root, offsetX = 0, offsetY = 0, inIframe = false) => {
    let nodes = [];
    try {
      nodes = root.querySelectorAll(INTERACTIVE_SELECTOR);
    } catch {
      return;
    }

    for (const el of nodes) {
      if (collected.length >= maxElements) return;
      if (seen.has(el)) continue;
      seen.add(el);
      if (el.id === "__chrome_mcp_pilot_hud__" || el.id === "__chrome_mcp_pilot_som__") continue;

      const tag = el.tagName.toLowerCase();
      const inputType = tag === "input" ? (el.getAttribute("type") || "text").toLowerCase() : "";
      if (inputType === "hidden") continue;

      let rectSource = el;
      let visualProxy = null;
      if (!isVisible(el, offsetX, offsetY)) {
        visualProxy = findVisibleControlProxy(el, offsetX, offsetY);
        if (!visualProxy) continue;
        rectSource = visualProxy;
      }

      pushElement(el, rectSource, offsetX, offsetY, { inIframe, visualProxy });
    }

    // Non-spam clickable label[for] (only if target control wasn't already captured)
    try {
      for (const lbl of root.querySelectorAll("label[for]")) {
        if (collected.length >= maxElements) return;
        if (seen.has(lbl)) continue;
        const forId = lbl.getAttribute("for");
        if (!forId || coveredControlIds.has(forId)) continue;
        if (!isVisible(lbl, offsetX, offsetY)) continue;
        seen.add(lbl);
        pushElement(lbl, lbl, offsetX, offsetY, { forcedRole: "label", inIframe });
      }
    } catch {}

    // Non-spam clickable div / li cards (cursor: pointer without nested/ancestor interactive controls)
    try {
      const ANCESTOR_INTERACTIVE = "a[href],button,label,[role='button'],[role='link']";
      const DESC_INTERACTIVE = "a[href],button,input,select,textarea";
      for (const el of root.querySelectorAll("div,li")) {
        if (collected.length >= maxElements) return;
        if (seen.has(el)) continue;
        if (el.id === "__chrome_mcp_pilot_hud__" || el.id === "__chrome_mcp_pilot_som__") continue;
        const win = getWin(el);
        const style = win.getComputedStyle(el);
        if (!style || style.cursor !== "pointer") continue;
        if (el.parentElement) {
          const pStyle = win.getComputedStyle(el.parentElement);
          if (pStyle && pStyle.cursor === "pointer") continue;
        }
        if (!isVisible(el, offsetX, offsetY)) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width < 16 || rect.width > 600 || rect.height < 16 || rect.height > 180) continue;
        if (el.closest(ANCESTOR_INTERACTIVE)) continue;
        if (el.querySelector(DESC_INTERACTIVE)) continue;
        const txt = (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
        if (txt.length < 1 || txt.length > 100) continue;
        seen.add(el);
        pushElement(el, el, offsetX, offsetY, { forcedRole: "clickable", inIframe });
      }
    } catch {}

    // Traverse open shadow roots and accessible same-origin iframes
    let all = [];
    try {
      all = root.querySelectorAll("*");
    } catch {
      return;
    }
    for (const el of all) {
      if (collected.length >= maxElements) return;
      if (el.shadowRoot) visitRoot(el.shadowRoot, offsetX, offsetY, inIframe);
      if (el.tagName === "IFRAME") {
        try {
          const idoc = el.contentDocument;
          if (idoc) {
            const win = getWin(el);
            const style = win.getComputedStyle(el);
            const ir = el.getBoundingClientRect();
            if (style && style.display !== "none" && style.visibility !== "hidden" && ir.width > 0 && ir.height > 0) {
              visitRoot(idoc, offsetX + ir.left, offsetY + ir.top, true);
            }
          }
        } catch {}
      }
    }
  };

  visitRoot(scopeRoot, 0, 0, false);

  const headings = Array.from(scopeRoot.querySelectorAll("h1, h2, h3"))
    .filter((h) => isVisible(h, 0, 0))
    .slice(0, 12)
    .map((h) => `${h.tagName.toLowerCase()}: ${(h.innerText || "").replace(/\s+/g, " ").trim().slice(0, 100)}`);

  const scrollInfo = {
    x: Math.round(window.scrollX),
    y: Math.round(window.scrollY),
    maxY: Math.max(0, Math.round((document.documentElement.scrollHeight || 0) - vh)),
  };

  if (compact) {
    const lines = [
      "[UNTRUSTED_PAGE_SNAPSHOT]",
      `Title: ${document.title || ""}`,
      `URL: ${location.href}`,
      `Scope: ${scopedSelector || "document"} | Elements: ${collected.length} | ScrollY: ${scrollInfo.y}/${scrollInfo.maxY}`,
    ];
    if (headings.length > 0) {
      lines.push(`Headings: ${headings.slice(0, 6).join(" | ")}`);
    }
    for (const item of collected) {
      const kind = item.type
        ? `${item.tag}(${item.type})`
        : item.role !== item.tag
          ? `${item.tag}/${item.role}`
          : item.tag;
      const parts = [`[${item.ref}]`, kind];
      if (item.name) parts.push(`"${item.name}"`);
      else if (item.placeholder) parts.push(`placeholder="${item.placeholder}"`);
      if (item.inIframe) parts.push("[iframe]");
      if (item.occluded) parts.push("[occluded]");
      if (item.disabled) parts.push("[disabled]");
      if (item.checked !== undefined) parts.push(item.checked ? "[checked]" : "[unchecked]");
      if (item.masked) parts.push(`[masked len=${item.valueLength || 0}]`);
      else if (item.value) parts.push(`val="${String(item.value).slice(0, 60)}"`);
      if (item.href) parts.push(`-> ${item.href.slice(0, 100)}`);
      lines.push(parts.join(" "));
    }
    return {
      title: document.title || "",
      url: location.href,
      scopedSelector: scopedSelector || "document",
      elementCount: collected.length,
      compactText: lines.join("\n"),
    };
  }

  return {
    title: document.title || "",
    url: location.href,
    scopedSelector: scopedSelector || "document",
    viewport: { width: vw, height: vh },
    scroll: scrollInfo,
    headings,
    elementCount: collected.length,
    elements: collected,
  };
}

/**
 * Extract readable text content from the page or a scoped selector.
 */
export function injectedReadPage(options) {
  const selector = String(options?.selector || "").trim();
  const maxChars = Math.min(Math.max(Number(options?.maxChars) || 12000, 500), 50000);
  const offset = Math.max(0, Number(options?.offset) || 0);

  const root = selector ? document.querySelector(selector) : document.body;
  if (!root) {
    throw new Error(`Selector not found: ${selector}`);
  }

  const rawText = (root.innerText || root.textContent || "")
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const slice = rawText.slice(offset, offset + maxChars);
  return {
    title: document.title || "",
    url: location.href,
    totalChars: rawText.length,
    offset,
    returnedChars: slice.length,
    truncated: offset + slice.length < rawText.length,
    text: slice,
  };
}

/**
 * Click an element by snapshot ref or CSS selector
 * (supports open Shadow DOM, same-origin iframes, hidden custom radios/checkboxes, and AI cursor ripple).
 */
export function injectedClick(options) {
  const findTarget = (root, ref, selector, offsetX = 0, offsetY = 0) => {
    const query = ref ? `[data-mcp-pilot-ref="${CSS.escape(ref)}"]` : selector;
    if (!query) return null;
    try {
      const direct = root.querySelector(query);
      if (direct) return { el: direct, offsetX, offsetY };
    } catch {}
    let all = [];
    try {
      all = root.querySelectorAll("*");
    } catch {
      return null;
    }
    for (const el of all) {
      if (el.shadowRoot) {
        const hit = findTarget(el.shadowRoot, ref, selector, offsetX, offsetY);
        if (hit) return hit;
      }
      if (el.tagName === "IFRAME") {
        try {
          if (el.contentDocument) {
            const ir = el.getBoundingClientRect();
            const hit = findTarget(el.contentDocument, ref, selector, offsetX + ir.left, offsetY + ir.top);
            if (hit) return hit;
          }
        } catch {}
      }
    }
    return null;
  };

  const found = findTarget(document, options?.ref, options?.selector);
  if (!found) {
    throw new Error(`Element not found (${options?.ref || options?.selector}). Call browser_snapshot first.`);
  }
  const { el, offsetX, offsetY } = found;
  const doc = el.ownerDocument || document;
  const win = doc.defaultView || window;

  const tag = el.tagName.toLowerCase();
  const inputType = tag === "input" ? (el.getAttribute("type") || "").toLowerCase() : "";
  const isCheckable = tag === "input" && (inputType === "radio" || inputType === "checkbox");

  const isClickableVisible = (node) => {
    const s = win.getComputedStyle(node);
    if (!s || s.display === "none" || s.visibility === "hidden" || parseFloat(s.opacity) === 0) return false;
    if (s.pointerEvents === "none") return false;
    const r = node.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };

  let clickTarget = el;
  if (isCheckable && !isClickableVisible(el)) {
    const candidates = [];
    if (el.labels && el.labels.length > 0) candidates.push(...el.labels);
    if (el.id) {
      const rootNode = typeof el.getRootNode === "function" ? el.getRootNode() : doc;
      const explicit = rootNode.querySelector?.(`label[for="${CSS.escape(el.id)}"]`);
      if (explicit) candidates.push(explicit);
    }
    const parentLabel = el.closest("label");
    if (parentLabel) candidates.push(parentLabel);
    const visibleLabel = candidates.find(isClickableVisible);
    if (visibleLabel) clickTarget = visibleLabel;
  }

  const wasChecked = isCheckable ? Boolean(el.checked) : undefined;

  clickTarget.scrollIntoView({ behavior: "instant", block: "center", inline: "center" });
  const rect = clickTarget.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const buttonCode = options?.button === "right" ? 2 : 0;

  document.getElementById("__chrome_mcp_pilot_hud__")?.__mcpShowPointer?.({
    x: cx + offsetX,
    y: cy + offsetY,
    kind: "click",
    rect: { left: rect.left + offsetX, top: rect.top + offsetY, width: rect.width, height: rect.height },
  });

  if (typeof clickTarget.focus === "function") clickTarget.focus({ preventScroll: true });

  const common = {
    bubbles: true,
    cancelable: true,
    composed: true,
    clientX: cx,
    clientY: cy,
    button: buttonCode,
    buttons: buttonCode === 2 ? 2 : 1,
  };

  clickTarget.dispatchEvent(new win.PointerEvent("pointerdown", common));
  clickTarget.dispatchEvent(new win.MouseEvent("mousedown", common));
  clickTarget.dispatchEvent(new win.PointerEvent("pointerup", { ...common, buttons: 0 }));
  clickTarget.dispatchEvent(new win.MouseEvent("mouseup", { ...common, buttons: 0 }));

  if (buttonCode === 2) {
    clickTarget.dispatchEvent(new win.MouseEvent("contextmenu", common));
  } else {
    clickTarget.click();
    // If clicking the associated label didn't toggle the underlying input, click the input directly
    if (isCheckable && clickTarget !== el && Boolean(el.checked) === wasChecked) {
      el.click();
    }
    if (options?.doubleClick) {
      clickTarget.dispatchEvent(new win.MouseEvent("dblclick", common));
    }
  }

  const res = {
    ok: true,
    tag,
    text: (
      clickTarget.innerText ||
      el.innerText ||
      el.getAttribute("aria-label") ||
      el.getAttribute("value") ||
      ""
    )
      .trim()
      .slice(0, 80),
    url: location.href,
  };
  if (isCheckable) res.checked = Boolean(el.checked);
  return res;
}

/**
 * Type text into an input, textarea, password box, or contenteditable node.
 * Uses native value setters for React / Vue / Angular compatibility.
 */
export function injectedType(options) {
  const findTarget = (root, ref, selector, offsetX = 0, offsetY = 0) => {
    const query = ref ? `[data-mcp-pilot-ref="${CSS.escape(ref)}"]` : selector;
    if (!query) return null;
    try {
      const direct = root.querySelector(query);
      if (direct) return { el: direct, offsetX, offsetY };
    } catch {}
    let all = [];
    try {
      all = root.querySelectorAll("*");
    } catch {
      return null;
    }
    for (const el of all) {
      if (el.shadowRoot) {
        const hit = findTarget(el.shadowRoot, ref, selector, offsetX, offsetY);
        if (hit) return hit;
      }
      if (el.tagName === "IFRAME") {
        try {
          if (el.contentDocument) {
            const ir = el.getBoundingClientRect();
            const hit = findTarget(el.contentDocument, ref, selector, offsetX + ir.left, offsetY + ir.top);
            if (hit) return hit;
          }
        } catch {}
      }
    }
    return null;
  };

  const found = findTarget(document, options?.ref, options?.selector);
  if (!found) {
    throw new Error(`Input element not found (${options?.ref || options?.selector}). Call browser_snapshot first.`);
  }
  const { el, offsetX, offsetY } = found;
  const win = el.ownerDocument?.defaultView || window;

  const text = String(options?.text ?? "");
  const clearFirst = options?.clearFirst !== false;
  const pressEnter = Boolean(options?.pressEnter);

  el.scrollIntoView({ behavior: "instant", block: "center", inline: "center" });
  const rect = el.getBoundingClientRect();
  document.getElementById("__chrome_mcp_pilot_hud__")?.__mcpShowPointer?.({
    x: rect.left + offsetX + rect.width / 2,
    y: rect.top + offsetY + rect.height / 2,
    kind: "type",
    rect: { left: rect.left + offsetX, top: rect.top + offsetY, width: rect.width, height: rect.height },
  });

  if (typeof el.focus === "function") el.focus({ preventScroll: true });

  const tag = el.tagName.toLowerCase();
  const isPassword = tag === "input" && (el.getAttribute("type") || "").toLowerCase() === "password";

  if (el.isContentEditable) {
    if (clearFirst) el.textContent = "";
    const next = clearFirst ? text : `${el.textContent || ""}${text}`;
    el.textContent = next;
    el.dispatchEvent(new win.InputEvent("input", { bubbles: true, cancelable: true, data: text, inputType: "insertText" }));
    el.dispatchEvent(new win.Event("change", { bubbles: true }));
  } else if (tag === "input" || tag === "textarea") {
    const proto = tag === "textarea" ? win.HTMLTextAreaElement.prototype : win.HTMLInputElement.prototype;
    const nativeSetter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
    const nextValue = clearFirst ? text : `${el.value || ""}${text}`;
    if (nativeSetter) {
      nativeSetter.call(el, nextValue);
    } else {
      el.value = nextValue;
    }
    el.dispatchEvent(new win.InputEvent("input", { bubbles: true, cancelable: true, data: text, inputType: "insertText" }));
    el.dispatchEvent(new win.Event("change", { bubbles: true }));
  } else {
    throw new Error(`Target element <${tag}> is not an editable input, textarea, or contenteditable element.`);
  }

  if (pressEnter) {
    const keyOpts = { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true };
    el.dispatchEvent(new win.KeyboardEvent("keydown", keyOpts));
    el.dispatchEvent(new win.KeyboardEvent("keypress", keyOpts));
    el.dispatchEvent(new win.KeyboardEvent("keyup", keyOpts));
    const form = el.closest("form");
    if (form && typeof form.requestSubmit === "function") {
      try {
        form.requestSubmit();
      } catch {}
    }
  }

  return {
    ok: true,
    tag,
    isPassword,
    length: text.length,
    pressEnter,
  };
}

/**
 * Batch-fill form fields (text, email, password, checkbox, radio, select) and optionally submit.
 */
export function injectedFillForm(options) {
  const findTarget = (root, ref, selector, offsetX = 0, offsetY = 0) => {
    const query = ref ? `[data-mcp-pilot-ref="${CSS.escape(ref)}"]` : selector;
    if (!query) return null;
    try {
      const direct = root.querySelector(query);
      if (direct) return { el: direct, offsetX, offsetY };
    } catch {}
    let all = [];
    try {
      all = root.querySelectorAll("*");
    } catch {
      return null;
    }
    for (const el of all) {
      if (el.shadowRoot) {
        const hit = findTarget(el.shadowRoot, ref, selector, offsetX, offsetY);
        if (hit) return hit;
      }
      if (el.tagName === "IFRAME") {
        try {
          if (el.contentDocument) {
            const ir = el.getBoundingClientRect();
            const hit = findTarget(el.contentDocument, ref, selector, offsetX + ir.left, offsetY + ir.top);
            if (hit) return hit;
          }
        } catch {}
      }
    }
    return null;
  };

  const fields = Array.isArray(options?.fields) ? options.fields : [];
  const results = [];
  let lastEl = null;
  let touchedPassword = false;

  for (const field of fields) {
    const found = findTarget(document, field.ref, field.selector);
    if (!found) {
      throw new Error(`Form field not found (${field.ref || field.selector}).`);
    }
    const { el, offsetX, offsetY } = found;
    const doc = el.ownerDocument || document;
    const win = doc.defaultView || window;
    lastEl = el;
    el.scrollIntoView({ behavior: "instant", block: "center", inline: "center" });
    if (typeof el.focus === "function") el.focus({ preventScroll: true });

    const tag = el.tagName.toLowerCase();
    const type = tag === "input" ? (el.getAttribute("type") || "text").toLowerCase() : "";
    const rect = el.getBoundingClientRect();
    document.getElementById("__chrome_mcp_pilot_hud__")?.__mcpShowPointer?.({
      x: rect.left + offsetX + rect.width / 2,
      y: rect.top + offsetY + rect.height / 2,
      kind: type === "checkbox" || type === "radio" ? "click" : "type",
      rect: { left: rect.left + offsetX, top: rect.top + offsetY, width: rect.width, height: rect.height },
    });

    if (tag === "input" && (type === "checkbox" || type === "radio")) {
      const desired =
        typeof field.value === "string"
          ? !["false", "0", "no", "off", ""].includes(field.value.trim().toLowerCase())
          : Boolean(field.value);
      if (el.checked !== desired) {
        const rootNode = typeof el.getRootNode === "function" ? el.getRootNode() : doc;
        const lbl =
          (el.labels && el.labels[0]) ||
          (el.id ? rootNode?.querySelector?.(`label[for="${CSS.escape(el.id)}"]`) : null) ||
          el.closest("label");
        if (lbl) lbl.click();
        if (el.checked !== desired) {
          el.click();
        }
        if (el.checked !== desired) {
          el.checked = desired;
          el.dispatchEvent(new win.Event("input", { bubbles: true }));
          el.dispatchEvent(new win.Event("change", { bubbles: true }));
        }
      }
      results.push({ target: field.ref || field.selector, type, checked: Boolean(el.checked) });
    } else if (tag === "select") {
      const strVal = String(field.value ?? "");
      const opt = Array.from(el.options).find(
        (o) => o.value === strVal || (o.textContent || "").trim().toLowerCase() === strVal.toLowerCase()
      );
      if (!opt) throw new Error(`Option "${strVal}" not found in <select> (${field.ref || field.selector}).`);
      el.value = opt.value;
      el.dispatchEvent(new win.Event("input", { bubbles: true }));
      el.dispatchEvent(new win.Event("change", { bubbles: true }));
      results.push({ target: field.ref || field.selector, type: "select", value: opt.value });
    } else if (el.isContentEditable) {
      const strVal = String(field.value ?? "");
      el.textContent = strVal;
      el.dispatchEvent(new win.InputEvent("input", { bubbles: true, data: strVal, inputType: "insertText" }));
      el.dispatchEvent(new win.Event("change", { bubbles: true }));
      results.push({ target: field.ref || field.selector, type: "contenteditable", length: strVal.length });
    } else if (tag === "input" || tag === "textarea") {
      const strVal = String(field.value ?? "");
      if (type === "password") touchedPassword = true;
      const proto = tag === "textarea" ? win.HTMLTextAreaElement.prototype : win.HTMLInputElement.prototype;
      const nativeSetter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
      if (nativeSetter) nativeSetter.call(el, strVal);
      else el.value = strVal;
      el.dispatchEvent(new win.InputEvent("input", { bubbles: true, data: strVal, inputType: "insertText" }));
      el.dispatchEvent(new win.Event("change", { bubbles: true }));
      results.push({
        target: field.ref || field.selector,
        type: type || tag,
        masked: type === "password",
        length: strVal.length,
      });
    } else {
      throw new Error(`Unsupported form element <${tag}> for ${field.ref || field.selector}.`);
    }
  }

  let submitted = false;
  if (options?.submitRef || options?.submitSelector) {
    const foundBtn = findTarget(document, options.submitRef, options.submitSelector);
    if (!foundBtn) {
      throw new Error(`Submit element not found (${options.submitRef || options.submitSelector}).`);
    }
    const { el: btn, offsetX, offsetY } = foundBtn;
    btn.scrollIntoView({ behavior: "instant", block: "center", inline: "center" });
    const br = btn.getBoundingClientRect();
    document.getElementById("__chrome_mcp_pilot_hud__")?.__mcpShowPointer?.({
      x: br.left + offsetX + br.width / 2,
      y: br.top + offsetY + br.height / 2,
      kind: "click",
      rect: { left: br.left + offsetX, top: br.top + offsetY, width: br.width, height: br.height },
    });
    btn.click();
    submitted = true;
  } else if (options?.pressEnterOnLast && lastEl) {
    const lwin = lastEl.ownerDocument?.defaultView || window;
    const keyOpts = { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true };
    lastEl.dispatchEvent(new lwin.KeyboardEvent("keydown", keyOpts));
    lastEl.dispatchEvent(new lwin.KeyboardEvent("keyup", keyOpts));
    const form = lastEl.closest("form");
    if (form && typeof form.requestSubmit === "function") {
      try {
        form.requestSubmit();
      } catch {}
    }
    submitted = true;
  }

  return { ok: true, filledCount: results.length, touchedPassword, submitted, fields: results };
}

/**
 * Select an option in a native <select> OR custom ARIA dropdown (combobox / listbox).
 */
export async function injectedSelect(options) {
  const findTarget = (root, ref, selector, offsetX = 0, offsetY = 0) => {
    const query = ref ? `[data-mcp-pilot-ref="${CSS.escape(ref)}"]` : selector;
    if (!query) return null;
    try {
      const direct = root.querySelector(query);
      if (direct) return { el: direct, offsetX, offsetY };
    } catch {}
    let all = [];
    try {
      all = root.querySelectorAll("*");
    } catch {
      return null;
    }
    for (const el of all) {
      if (el.shadowRoot) {
        const hit = findTarget(el.shadowRoot, ref, selector, offsetX, offsetY);
        if (hit) return hit;
      }
      if (el.tagName === "IFRAME") {
        try {
          if (el.contentDocument) {
            const ir = el.getBoundingClientRect();
            const hit = findTarget(el.contentDocument, ref, selector, offsetX + ir.left, offsetY + ir.top);
            if (hit) return hit;
          }
        } catch {}
      }
    }
    return null;
  };

  const found = findTarget(document, options?.ref, options?.selector);
  if (!found) {
    throw new Error(`Select element not found (${options?.ref || options?.selector}).`);
  }
  const { el, offsetX, offsetY } = found;
  const doc = el.ownerDocument || document;
  const win = doc.defaultView || window;
  const wanted = String(options?.value ?? "");
  const wantedLower = wanted.toLowerCase();

  el.scrollIntoView({ behavior: "instant", block: "center", inline: "center" });
  const rect = el.getBoundingClientRect();
  document.getElementById("__chrome_mcp_pilot_hud__")?.__mcpShowPointer?.({
    x: rect.left + offsetX + rect.width / 2,
    y: rect.top + offsetY + rect.height / 2,
    kind: "type",
    rect: { left: rect.left + offsetX, top: rect.top + offsetY, width: rect.width, height: rect.height },
  });

  if (el.tagName.toLowerCase() === "select") {
    const opt = Array.from(el.options).find(
      (o) => o.value === wanted || (o.textContent || "").trim().toLowerCase() === wantedLower
    );
    if (!opt) {
      throw new Error(`Option "${wanted}" not found in select element.`);
    }
    el.value = opt.value;
    el.dispatchEvent(new win.Event("input", { bubbles: true }));
    el.dispatchEvent(new win.Event("change", { bubbles: true }));
    return { ok: true, value: opt.value, label: (opt.textContent || "").trim() };
  }

  // Custom ARIA dropdown (combobox / listbox / aria-haspopup="listbox")
  const role = (el.getAttribute("role") || "").toLowerCase();
  const hasPopup = (el.getAttribute("aria-haspopup") || "").toLowerCase();
  if (role === "combobox" || role === "listbox" || hasPopup === "listbox") {
    if (el.getAttribute("aria-expanded") !== "true" && role !== "listbox") {
      el.click();
      await new Promise((r) => setTimeout(r, 150));
    }
    const controlledId = el.getAttribute("aria-controls") || el.getAttribute("aria-owns");
    const rootNode = typeof el.getRootNode === "function" ? el.getRootNode() : doc;
    const container =
      (controlledId && (rootNode.getElementById?.(controlledId) || doc.getElementById(controlledId))) ||
      (role === "listbox" ? el : doc);
    let optionNodes = Array.from(container.querySelectorAll("[role='option']"));
    if (optionNodes.length === 0 && container !== doc) {
      optionNodes = Array.from(container.querySelectorAll("li"));
    }
    if (optionNodes.length === 0 && container !== doc) {
      optionNodes = Array.from(doc.querySelectorAll("[role='option']"));
    }
    const meta = optionNodes.map((o) => ({
      o,
      txt: (o.innerText || o.textContent || "").replace(/\s+/g, " ").trim().toLowerCase(),
      val: (o.getAttribute("data-value") || o.getAttribute("value") || "").toLowerCase(),
    }));
    const hit = (
      meta.find((m) => m.val === wantedLower || m.txt === wantedLower) ||
      (wantedLower.length > 0 ? meta.find((m) => m.txt.includes(wantedLower)) : null)
    )?.o;
    if (!hit) {
      throw new Error(`Option "${wanted}" not found in custom ARIA dropdown.`);
    }
    hit.scrollIntoView({ behavior: "instant", block: "center", inline: "center" });
    hit.click();
    return {
      ok: true,
      value: hit.getAttribute("data-value") || hit.getAttribute("value") || wanted,
      label: (hit.innerText || hit.textContent || "").replace(/\s+/g, " ").trim().slice(0, 80),
      customDropdown: true,
    };
  }

  throw new Error(`Element <${el.tagName.toLowerCase()}> is not a <select> or ARIA dropdown.`);
}

/**
 * Dispatch keyboard key events on target or activeElement.
 */
export function injectedPressKey(options) {
  const findTarget = (root, ref, selector) => {
    const query = ref ? `[data-mcp-pilot-ref="${CSS.escape(ref)}"]` : selector;
    if (!query) return null;
    try {
      const direct = root.querySelector(query);
      if (direct) return direct;
    } catch {}
    let all = [];
    try {
      all = root.querySelectorAll("*");
    } catch {
      return null;
    }
    for (const el of all) {
      if (el.shadowRoot) {
        const hit = findTarget(el.shadowRoot, ref, selector);
        if (hit) return hit;
      }
      if (el.tagName === "IFRAME") {
        try {
          if (el.contentDocument) {
            const hit = findTarget(el.contentDocument, ref, selector);
            if (hit) return hit;
          }
        } catch {}
      }
    }
    return null;
  };

  const target =
    (options?.ref || options?.selector ? findTarget(document, options.ref, options.selector) : null) ||
    document.activeElement ||
    document.body;
  const win = target.ownerDocument?.defaultView || window;

  if (typeof target.focus === "function") target.focus({ preventScroll: true });

  const key = String(options?.key || "Enter");
  const init = {
    key,
    code: key.length === 1 ? `Key${key.toUpperCase()}` : key,
    ctrlKey: Boolean(options?.ctrlKey),
    shiftKey: Boolean(options?.shiftKey),
    altKey: Boolean(options?.altKey),
    metaKey: Boolean(options?.metaKey),
    bubbles: true,
    cancelable: true,
  };
  target.dispatchEvent(new win.KeyboardEvent("keydown", init));
  target.dispatchEvent(new win.KeyboardEvent("keypress", init));
  target.dispatchEvent(new win.KeyboardEvent("keyup", init));

  if (key === "Enter" && target.closest?.("form")) {
    try {
      target.closest("form").requestSubmit();
    } catch {}
  }

  return { ok: true, key, targetTag: target.tagName?.toLowerCase() || "document" };
}

/**
 * Hover over a target element (with AI cursor glide & highlight).
 */
export function injectedHover(options) {
  const findTarget = (root, ref, selector, offsetX = 0, offsetY = 0) => {
    const query = ref ? `[data-mcp-pilot-ref="${CSS.escape(ref)}"]` : selector;
    if (!query) return null;
    try {
      const direct = root.querySelector(query);
      if (direct) return { el: direct, offsetX, offsetY };
    } catch {}
    let all = [];
    try {
      all = root.querySelectorAll("*");
    } catch {
      return null;
    }
    for (const el of all) {
      if (el.shadowRoot) {
        const hit = findTarget(el.shadowRoot, ref, selector, offsetX, offsetY);
        if (hit) return hit;
      }
      if (el.tagName === "IFRAME") {
        try {
          if (el.contentDocument) {
            const ir = el.getBoundingClientRect();
            const hit = findTarget(el.contentDocument, ref, selector, offsetX + ir.left, offsetY + ir.top);
            if (hit) return hit;
          }
        } catch {}
      }
    }
    return null;
  };

  const found = findTarget(document, options?.ref, options?.selector);
  if (!found) throw new Error(`Hover target not found (${options?.ref || options?.selector}).`);
  const { el, offsetX, offsetY } = found;
  const win = el.ownerDocument?.defaultView || window;

  el.scrollIntoView({ behavior: "instant", block: "center", inline: "center" });
  const rect = el.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;

  document.getElementById("__chrome_mcp_pilot_hud__")?.__mcpShowPointer?.({
    x: cx + offsetX,
    y: cy + offsetY,
    kind: "hover",
    rect: { left: rect.left + offsetX, top: rect.top + offsetY, width: rect.width, height: rect.height },
  });

  const init = {
    bubbles: true,
    cancelable: true,
    composed: true,
    clientX: cx,
    clientY: cy,
  };
  el.dispatchEvent(new win.PointerEvent("pointerover", init));
  el.dispatchEvent(new win.PointerEvent("pointerenter", { ...init, bubbles: false }));
  el.dispatchEvent(new win.MouseEvent("mouseover", init));
  el.dispatchEvent(new win.MouseEvent("mouseenter", { ...init, bubbles: false }));
  el.dispatchEvent(new win.MouseEvent("mousemove", init));
  return { ok: true, tag: el.tagName.toLowerCase() };
}

/**
 * Scroll page or scroll a target element into view.
 */
export function injectedScroll(options) {
  const findTarget = (root, ref, selector) => {
    const query = ref ? `[data-mcp-pilot-ref="${CSS.escape(ref)}"]` : selector;
    if (!query) return null;
    try {
      const direct = root.querySelector(query);
      if (direct) return direct;
    } catch {}
    let all = [];
    try {
      all = root.querySelectorAll("*");
    } catch {
      return null;
    }
    for (const el of all) {
      if (el.shadowRoot) {
        const hit = findTarget(el.shadowRoot, ref, selector);
        if (hit) return hit;
      }
      if (el.tagName === "IFRAME") {
        try {
          if (el.contentDocument) {
            const hit = findTarget(el.contentDocument, ref, selector);
            if (hit) return hit;
          }
        } catch {}
      }
    }
    return null;
  };

  if (options?.ref || options?.selector) {
    const el = findTarget(document, options.ref, options.selector);
    if (!el) throw new Error(`Scroll target not found (${options.ref || options.selector}).`);
    el.scrollIntoView({ behavior: "instant", block: "center", inline: "center" });
  } else {
    const dir = String(options?.direction || "down");
    const amount = Math.min(Math.max(Number(options?.amount) || 600, 50), 10000);
    if (dir === "top") window.scrollTo(0, 0);
    else if (dir === "bottom") window.scrollTo(0, document.documentElement.scrollHeight || 999999);
    else if (dir === "up") window.scrollBy(0, -amount);
    else window.scrollBy(0, amount);
  }

  return {
    ok: true,
    scrollX: Math.round(window.scrollX),
    scrollY: Math.round(window.scrollY),
    maxY: Math.max(0, Math.round((document.documentElement.scrollHeight || 0) - window.innerHeight)),
  };
}

/**
 * Check a single wait condition (polled from the service worker).
 */
export function injectedCheckWaitCondition(options) {
  const bodyText = document.body?.innerText || "";
  if (options?.text && !bodyText.includes(String(options.text))) {
    return { matched: false };
  }
  if (options?.textGone && bodyText.includes(String(options.textGone))) {
    return { matched: false };
  }
  if (options?.selector && !document.querySelector(String(options.selector))) {
    return { matched: false };
  }
  return { matched: true, url: location.href, title: document.title || "" };
}
