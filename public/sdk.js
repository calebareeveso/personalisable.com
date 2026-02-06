/**
 * ============================================================
 *  Remixer SDK v2 — AI Website Personalization
 *  Vanilla JS · Shadow DOM · Element Inspector · Monochrome UI
 * ============================================================
 */
(function () {
  "use strict";

  // ============================================================
  //  CONFIGURATION
  // ============================================================
  var _scriptEl = document.currentScript;
  var API_BASE = _scriptEl ? new URL(_scriptEl.src).origin : "";
  var LS_PID_KEY = "remixer_p_id";
  var LS_CSS_KEY = "remixer_css";
  var LS_HISTORY_KEY = "remixer_chat_history";

  // ============================================================
  //  SVG ICONS  (stroke-based, Vercel/Lucide style)
  // ============================================================
  var IC_SPARKLE =
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none">' +
    '<path d="M12 2l2.09 6.26L20.18 10l-6.09 1.74L12 18l-2.09-6.26' +
    'L3.82 10l6.09-1.74L12 2z" fill="currentColor"/>' +
    '<path d="M20 14l.94 2.82 2.82.94-2.82.94L20 21.52l-.94-2.82' +
    '-2.82-.94 2.82-.94L20 14z" fill="currentColor" opacity=".45"/></svg>';

  var IC_CURSOR =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" ' +
    'stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
    'stroke-linejoin="round"><path d="M5 3l14 8-7 2-2 7z"/></svg>';

  var IC_SETTINGS =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" ' +
    'stroke="currentColor" stroke-width="2" stroke-linecap="round">' +
    '<line x1="4" y1="8" x2="20" y2="8"/>' +
    '<line x1="4" y1="16" x2="20" y2="16"/>' +
    '<circle cx="8" cy="8" r="2"/><circle cx="16" cy="16" r="2"/></svg>';

  var IC_CLOSE =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" ' +
    'stroke="currentColor" stroke-width="2" stroke-linecap="round">' +
    '<line x1="18" y1="6" x2="6" y2="18"/>' +
    '<line x1="6" y1="6" x2="18" y2="18"/></svg>';

  var IC_SEND =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" ' +
    'stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
    'stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/>' +
    '<polyline points="5 12 12 5 19 12"/></svg>';

  var IC_CODE =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" ' +
    'stroke="currentColor" stroke-width="2" stroke-linecap="round">' +
    '<polyline points="16 18 22 12 16 6"/>' +
    '<polyline points="8 6 2 12 8 18"/></svg>';

  // ============================================================
  //  UTILITIES
  // ============================================================
  function generatePId() {
    return (
      "p_" +
      Math.random().toString(36).substring(2, 10) +
      Date.now().toString(36)
    );
  }

  function getUrlParam(key) {
    return new URLSearchParams(window.location.search).get(key);
  }

  function setUrlParam(key, value) {
    var url = new URL(window.location.href);
    url.searchParams.set(key, value);
    window.history.replaceState({}, "", url.toString());
  }

  function escapeHtml(s) {
    var d = document.createElement("div");
    d.textContent = s;
    return d.innerHTML;
  }

  // ============================================================
  //  STORAGE MODULE
  // ============================================================
  var Store = {
    getPId: function () {
      return localStorage.getItem(LS_PID_KEY);
    },
    setPId: function (id) {
      localStorage.setItem(LS_PID_KEY, id);
    },
    getCSS: function () {
      return localStorage.getItem(LS_CSS_KEY) || "";
    },
    setCSS: function (css) {
      localStorage.setItem(LS_CSS_KEY, css);
    },
    getHistory: function () {
      try {
        return JSON.parse(localStorage.getItem(LS_HISTORY_KEY) || "[]");
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (_e) {
        return [];
      }
    },
    setHistory: function (h) {
      localStorage.setItem(LS_HISTORY_KEY, JSON.stringify(h));
    },
  };

  // ============================================================
  //  API CLIENT
  // ============================================================
  var Api = {
    getPersonalization: async function (pId) {
      try {
        var res = await fetch(
          API_BASE + "/api/personalization?p_id=" + encodeURIComponent(pId),
        );
        if (!res.ok) return null;
        return await res.json();
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (_e) {
        return null;
      }
    },

    savePersonalization: async function (pId, css, chatHistory) {
      try {
        await fetch(API_BASE + "/api/personalization", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            p_id: pId,
            site_url: window.location.origin + window.location.pathname,
            css: css,
            chat_history: chatHistory,
          }),
        });
      } catch (e) {
        console.warn("[Remixer] Save failed:", e);
      }
    },

    streamChat: async function (
      messages,
      contextHtml,
      currentCss,
      focusedHtml,
    ) {
      return fetch(API_BASE + "/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: messages,
          context_html: contextHtml,
          current_css: currentCss,
          focused_element_html: focusedHtml || null,
        }),
      });
    },
  };

  // ============================================================
  //  DOM UTILS — CONTEXT SCRAPER
  // ============================================================
  function scrapePageContext() {
    var clone = document.body.cloneNode(true);
    var toRemove = clone.querySelectorAll(
      "script, svg, style, #remixer-host, #remixer-overlay, #remixer-highlighter, noscript, iframe",
    );
    for (var i = 0; i < toRemove.length; i++) toRemove[i].remove();

    var walker = document.createTreeWalker(
      clone,
      NodeFilter.SHOW_TEXT,
      null,
      false,
    );
    while (walker.nextNode()) {
      var node = walker.currentNode;
      if (node.textContent && node.textContent.trim().length > 100) {
        node.textContent = node.textContent.trim().substring(0, 100) + "...";
      }
    }

    var html = clone.innerHTML;
    html = html.replace(/\s{2,}/g, " ").replace(/>\s+</g, "><");
    if (html.length > 8000)
      html = html.substring(0, 8000) + "<!-- truncated -->";
    return html;
  }

  // ============================================================
  //  CSS ENGINE
  // ============================================================
  var currentCSS = "";

  function applyCSS(css) {
    var styleEl = document.getElementById("remixer-style");
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = "remixer-style";
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = css;
  }

  function addCSSRule(target, result) {
    var importantResult = result
      .split(";")
      .map(function (p) {
        return p.trim();
      })
      .filter(Boolean)
      .map(function (p) {
        return p.indexOf("!important") !== -1 ? p : p + " !important";
      })
      .join("; ");
    importantResult += ";";

    var rule = target + " { " + importantResult + " }";
    currentCSS += "\n" + rule;
    applyCSS(currentCSS);
    Store.setCSS(currentCSS);
    return rule;
  }

  function setFullCSS(css) {
    currentCSS = css || "";
    applyCSS(currentCSS);
    Store.setCSS(currentCSS);
  }

  function parseAndApplyResponse(text) {
    try {
      var trimmed = text.trim();
      var parsed;

      if (trimmed.charAt(0) === "[" || trimmed.charAt(0) === "{") {
        parsed = JSON.parse(trimmed);
      } else {
        var jsonMatch = trimmed.match(/(\[[\s\S]*\]|\{[\s\S]*\})/);
        if (jsonMatch) {
          parsed = JSON.parse(jsonMatch[1]);
        } else {
          return null;
        }
      }

      var changes = Array.isArray(parsed) ? parsed : [parsed];
      var appliedRules = [];
      var comments = [];

      for (var i = 0; i < changes.length; i++) {
        var c = changes[i];
        if (c.target && c.result && c.type === "css") {
          var rule = addCSSRule(c.target, c.result);
          appliedRules.push(rule);
          if (c.comment) comments.push(c.comment);
        }
      }

      return appliedRules.length > 0
        ? { rules: appliedRules, comments: comments }
        : null;
    } catch (_e) {
      console.warn("[Remixer] JSON parse failed:", _e);
      return null;
    }
  }

  // ============================================================
  //  ELEMENT INSPECTOR
  // ============================================================
  var isInspecting = false;
  var selectedContext = null; // { label, html, selector }
  var highlighterEl = null;
  var highlighterLabelEl = null;
  var inspectCursorStyle = null;

  function isPartOfSDK(el) {
    var n = el;
    while (n) {
      if (
        n.id === "remixer-host" ||
        n.id === "remixer-overlay" ||
        n.id === "remixer-highlighter"
      )
        return true;
      n = n.parentElement;
    }
    return false;
  }

  function getElementLabel(el) {
    var label = el.tagName.toLowerCase();
    if (el.id) label += "#" + el.id;
    else if (el.className && typeof el.className === "string") {
      var cls = el.className.trim().split(/\s+/).slice(0, 2);
      if (cls.length && cls[0]) label += "." + cls.join(".");
    }
    return label;
  }

  function getSimplifiedOuterHTML(el) {
    var clone = el.cloneNode(true);
    var rm = clone.querySelectorAll("script, svg, style");
    for (var i = 0; i < rm.length; i++) rm[i].remove();
    var html = clone.outerHTML;
    if (html.length > 2000)
      html = html.substring(0, 2000) + "<!-- truncated -->";
    return html;
  }

  function createHighlighter() {
    highlighterEl = document.createElement("div");
    highlighterEl.id = "remixer-highlighter";
    highlighterEl.style.cssText =
      "position:fixed;pointer-events:none;z-index:2147483645;" +
      "border:2px solid #000;background:rgba(0,0,0,0.04);" +
      "transition:top .06s,left .06s,width .06s,height .06s;" +
      "border-radius:3px;display:none;";

    highlighterLabelEl = document.createElement("div");
    highlighterLabelEl.style.cssText =
      "position:absolute;bottom:100%;left:0;margin-bottom:4px;" +
      "background:#000;color:#fff;font-size:11px;padding:2px 8px;" +
      "border-radius:4px;font-family:'SF Mono',SFMono-Regular,Menlo,monospace;" +
      "white-space:nowrap;line-height:1.4;";
    highlighterEl.appendChild(highlighterLabelEl);
    document.body.appendChild(highlighterEl);
  }

  function updateHighlighter(el) {
    if (!highlighterEl) createHighlighter();
    var rect = el.getBoundingClientRect();
    highlighterEl.style.top = rect.top + "px";
    highlighterEl.style.left = rect.left + "px";
    highlighterEl.style.width = rect.width + "px";
    highlighterEl.style.height = rect.height + "px";
    highlighterEl.style.display = "block";
    highlighterLabelEl.textContent = getElementLabel(el);
  }

  function removeHighlighter() {
    if (highlighterEl) {
      highlighterEl.remove();
      highlighterEl = null;
      highlighterLabelEl = null;
    }
  }

  function setInspectCursor(active) {
    if (active) {
      if (!inspectCursorStyle) {
        inspectCursorStyle = document.createElement("style");
        inspectCursorStyle.id = "remixer-inspect-cursor";
        document.head.appendChild(inspectCursorStyle);
      }
      inspectCursorStyle.textContent =
        "*, *::before, *::after { cursor: crosshair !important; }";
    } else {
      if (inspectCursorStyle) {
        inspectCursorStyle.remove();
        inspectCursorStyle = null;
      }
    }
  }

  function onInspectMove(e) {
    if (!isInspecting) return;
    var target = e.target;
    if (isPartOfSDK(target)) {
      if (highlighterEl) highlighterEl.style.display = "none";
      return;
    }
    updateHighlighter(target);
  }

  function onInspectClick(e) {
    if (!isInspecting) return;
    var target = e.target;
    if (isPartOfSDK(target)) return;

    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    selectedContext = {
      label: getElementLabel(target),
      html: getSimplifiedOuterHTML(target),
      selector: getElementLabel(target),
    };

    stopInspecting();
    updateContextStage();
  }

  function startInspecting() {
    isInspecting = true;
    setInspectCursor(true);
    document.addEventListener("mousemove", onInspectMove, true);
    document.addEventListener("click", onInspectClick, true);
    updateInspectButton();
  }

  function stopInspecting() {
    isInspecting = false;
    setInspectCursor(false);
    removeHighlighter();
    document.removeEventListener("mousemove", onInspectMove, true);
    document.removeEventListener("click", onInspectClick, true);
    updateInspectButton();
  }

  function toggleInspecting() {
    if (isInspecting) {
      stopInspecting();
    } else {
      startInspecting();
    }
  }

  function clearSelectedContext() {
    selectedContext = null;
    updateContextStage();
  }

  // References filled after widget creation
  var inspectBtn = null;
  var contextStageEl = null;

  function updateInspectButton() {
    if (!inspectBtn) return;
    if (isInspecting) {
      inspectBtn.classList.add("active");
    } else {
      inspectBtn.classList.remove("active");
    }
  }

  function updateContextStage() {
    if (!contextStageEl) return;
    if (selectedContext) {
      contextStageEl.innerHTML =
        '<div class="context-tag">' +
        IC_CODE +
        '<span class="context-label">' +
        escapeHtml(selectedContext.label) +
        "</span>" +
        '<button class="context-dismiss">\u00d7</button>' +
        "</div>";
      contextStageEl.style.display = "block";
      var dismissBtn = contextStageEl.querySelector(".context-dismiss");
      if (dismissBtn) {
        dismissBtn.addEventListener("click", clearSelectedContext);
      }
    } else {
      contextStageEl.innerHTML = "";
      contextStageEl.style.display = "none";
    }
  }

  // ============================================================
  //  BLUR OVERLAY  (monochrome)
  // ============================================================
  var overlayEl = null;

  function showOverlay() {
    if (overlayEl) return;

    var kf = document.getElementById("remixer-overlay-kf");
    if (!kf) {
      kf = document.createElement("style");
      kf.id = "remixer-overlay-kf";
      kf.textContent =
        "@keyframes remixer-pulse{0%,100%{opacity:1}50%{opacity:.4}}";
      document.head.appendChild(kf);
    }

    overlayEl = document.createElement("div");
    overlayEl.id = "remixer-overlay";
    overlayEl.style.cssText =
      "position:fixed;top:0;left:0;right:0;bottom:0;" +
      "z-index:2147483646;" +
      "backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);" +
      "background:rgba(255,255,255,0.6);" +
      "display:flex;align-items:center;justify-content:center;" +
      "font-family:Inter,-apple-system,BlinkMacSystemFont,sans-serif;";

    var txt = document.createElement("div");
    txt.textContent = "Personalising\u2026";
    txt.style.cssText =
      "font-size:14px;font-weight:500;color:#000;letter-spacing:-0.01em;" +
      "animation:remixer-pulse 1.8s ease-in-out infinite;";
    overlayEl.appendChild(txt);
    document.body.appendChild(overlayEl);
  }

  function hideOverlay() {
    if (overlayEl) {
      overlayEl.remove();
      overlayEl = null;
    }
  }

  // ============================================================
  //  WIDGET STATE
  // ============================================================
  var chatMessages = [];
  var pId = null;
  var isOpen = false;
  var isSettingsOpen = false;
  var isSending = false;
  var shadowRoot = null;
  var messagesContainer = null;
  var chatPanel = null;

  // ============================================================
  //  WIDGET CSS — Monochrome / Vercel / Notion
  // ============================================================
  var WIDGET_CSS = [
    /* Reset */
    "*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }",

    /* ---- FAB ---- */
    ".fab {",
    "  position: fixed; bottom: 24px; right: 24px;",
    "  width: 48px; height: 48px; border-radius: 50%;",
    "  background: #000; border: none; cursor: pointer;",
    "  display: flex; align-items: center; justify-content: center;",
    "  box-shadow: 0 0 0 1px rgba(0,0,0,.08), 0 4px 12px rgba(0,0,0,.12);",
    "  transition: transform .15s ease, box-shadow .15s ease;",
    "  z-index: 10; color: #fff;",
    "}",
    ".fab:hover { transform: scale(1.06); box-shadow: 0 0 0 1px rgba(0,0,0,.08), 0 8px 20px rgba(0,0,0,.18); }",

    /* ---- Chat Panel ---- */
    ".chat-panel {",
    "  position: fixed; bottom: 88px; right: 24px;",
    "  width: 380px; height: 540px;",
    "  background: #fff; border-radius: 12px;",
    "  border: 1px solid #eaeaea;",
    "  box-shadow: 0 0 0 1px rgba(0,0,0,.05), 0 5px 20px rgba(0,0,0,.08);",
    "  display: flex; flex-direction: column; overflow: hidden;",
    "  opacity: 0; transform: translateY(16px) scale(0.97);",
    "  transition: opacity .2s ease, transform .2s ease;",
    "  pointer-events: none;",
    "  font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;",
    "  z-index: 10;",
    "}",
    ".chat-panel.open { opacity: 1; transform: translateY(0) scale(1); pointer-events: all; }",

    /* ---- Header ---- */
    ".chat-header {",
    "  background: #fff; border-bottom: 1px solid #eaeaea;",
    "  padding: 14px 16px; display: flex; align-items: center;",
    "  justify-content: space-between; flex-shrink: 0;",
    "}",
    ".chat-header-left { display: flex; align-items: center; gap: 8px; }",
    ".chat-header h3 { font-size: 14px; font-weight: 500; color: #000; letter-spacing: -0.01em; }",
    ".chat-header-actions { display: flex; gap: 2px; }",
    ".hdr-btn {",
    "  background: transparent; border: none; color: #000;",
    "  width: 32px; height: 32px; border-radius: 8px; cursor: pointer;",
    "  display: flex; align-items: center; justify-content: center;",
    "  transition: background .12s, opacity .12s; opacity: .55;",
    "}",
    ".hdr-btn:hover { opacity: 1; background: #f4f4f4; }",
    ".hdr-btn.active { background: #000; color: #fff; opacity: 1; }",

    /* ---- Messages ---- */
    ".messages {",
    "  flex: 1; overflow-y: auto; padding: 16px;",
    "  display: flex; flex-direction: column; gap: 10px;",
    "}",
    ".messages::-webkit-scrollbar { width: 3px; }",
    ".messages::-webkit-scrollbar-track { background: transparent; }",
    ".messages::-webkit-scrollbar-thumb { background: #ddd; border-radius: 2px; }",

    ".msg {",
    "  max-width: 85%; padding: 10px 14px; font-size: 13px;",
    "  line-height: 1.55; word-wrap: break-word; white-space: pre-wrap;",
    "}",
    ".msg.user {",
    "  align-self: flex-end; background: #f4f4f4; color: #000;",
    "  border-radius: 12px 12px 4px 12px;",
    "}",
    ".msg.assistant {",
    "  align-self: flex-start; color: #000;",
    "  padding: 10px 0 10px 14px;",
    "  border-left: 2px solid #eaeaea; border-radius: 0;",
    "}",
    ".msg.system {",
    "  align-self: center; background: #fafafa; color: #666;",
    "  font-size: 11.5px; border-radius: 6px; text-align: center;",
    "  border: 1px solid #eaeaea; padding: 6px 12px;",
    "}",
    ".msg.success {",
    "  align-self: flex-start; background: #fafafa; color: #000;",
    "  border: 1px solid #eaeaea; border-radius: 8px;",
    "  font-size: 12px; font-family: 'SF Mono', SFMono-Regular, Menlo, monospace;",
    "}",
    ".msg.success .success-header {",
    "  display: flex; align-items: center; gap: 6px; margin-bottom: 6px;",
    "  font-family: Inter, -apple-system, sans-serif; font-weight: 500; font-size: 12px; color: #22c55e;",
    "}",
    ".msg.success .comment-text {",
    "  font-family: Inter, -apple-system, sans-serif; font-size: 13px;",
    "  color: #000; line-height: 1.5; margin-bottom: 8px;",
    "}",
    ".code-details { margin-top: 2px; }",
    ".code-details summary {",
    "  font-family: Inter, -apple-system, sans-serif;",
    "  font-size: 11px; color: #666; cursor: pointer;",
    "  display: inline-flex; align-items: center; gap: 5px;",
    "  user-select: none; list-style: none; padding: 3px 0;",
    "}",
    ".code-details summary::-webkit-details-marker { display: none; }",
    ".code-details summary::marker { display: none; content: ''; }",
    ".code-details[open] summary { margin-bottom: 6px; }",
    ".code-details pre {",
    "  background: #f4f4f4; border: 1px solid #eaeaea;",
    "  border-radius: 6px; padding: 8px 10px; font-size: 11px;",
    "  font-family: 'SF Mono', SFMono-Regular, Menlo, monospace;",
    "  white-space: pre-wrap; word-break: break-all; color: #000;",
    "  line-height: 1.5; margin: 0;",
    "}",
    ".msg.error {",
    "  align-self: flex-start; background: #fafafa; color: #b91c1c;",
    "  border: 1px solid #eaeaea; border-radius: 8px; font-size: 12px;",
    "}",

    /* Context attachment (in chat above user msg) */
    ".context-attachment {",
    "  align-self: flex-end; display: inline-flex; align-items: center;",
    "  gap: 5px; background: #fafafa; border: 1px solid #eaeaea;",
    "  border-radius: 6px; padding: 4px 10px; font-size: 11px;",
    "  font-family: 'SF Mono', SFMono-Regular, Menlo, monospace;",
    "  color: #666; max-width: 85%; overflow: hidden;",
    "  text-overflow: ellipsis; white-space: nowrap;",
    "  min-height: 20px;",
    "}",
    ".context-attachment svg { flex-shrink: 0; }",

    /* ---- Typing indicator ---- */
    ".typing {",
    "  display: flex; gap: 5px; padding: 12px 14px;",
    "  align-self: flex-start;",
    "}",
    ".typing span {",
    "  width: 6px; height: 6px; background: #ccc;",
    "  border-radius: 50%; animation: rmx-bounce 1.4s ease-in-out infinite;",
    "}",
    ".typing span:nth-child(2) { animation-delay: .15s; }",
    ".typing span:nth-child(3) { animation-delay: .3s; }",
    "@keyframes rmx-bounce {",
    "  0%, 60%, 100% { transform: translateY(0); }",
    "  30% { transform: translateY(-5px); }",
    "}",

    /* ---- Context Stage (above input) ---- */
    ".context-stage {",
    "  display: none;",
    "}",
    ".context-tag {",
    "  display: inline-flex; align-items: center; gap: 6px;",
    "  background: #fafafa; border: 1px solid #eaeaea;",
    "  border-radius: 6px; padding: 5px 10px; font-size: 12px;",
    "  font-family: 'SF Mono', SFMono-Regular, Menlo, monospace; color: #666;",
    "}",
    ".context-tag svg { flex-shrink: 0; color: #666; }",
    ".context-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 200px; }",
    ".context-dismiss {",
    "  background: none; border: none; color: #999; cursor: pointer;",
    "  font-size: 15px; line-height: 1; padding: 0 0 0 4px;",
    "  transition: color .12s;",
    "}",
    ".context-dismiss:hover { color: #000; }",

    /* ---- Input Area ---- */
    ".chat-input-area {",
    "  padding: 12px 16px; border-top: 1px solid #eaeaea;",
    "  display: flex; gap: 8px; align-items: flex-end;",
    "  flex-shrink: 0; background: #fff;",
    "}",
    ".chat-input-column {",
    "  flex: 1; display: flex; flex-direction: column; gap: 6px; min-width: 0;",
    "}",
    ".chat-input-area input {",
    "  width: 100%; box-sizing: border-box; border: 1px solid #eaeaea; border-radius: 8px;",
    "  padding: 9px 12px; font-size: 13px; outline: none;",
    "  transition: border-color .12s; font-family: inherit;",
    "  background: #fff; color: #000;",
    "}",
    ".chat-input-area input::placeholder { color: #999; }",
    ".chat-input-area input:focus { border-color: #000; }",
    ".send-btn {",
    "  background: #000; border: none; color: #fff;",
    "  width: 34px; height: 34px; border-radius: 8px; cursor: pointer;",
    "  display: flex; align-items: center; justify-content: center;",
    "  transition: background .12s; flex-shrink: 0;",
    "}",
    ".send-btn:hover { background: #333; }",
    ".send-btn:disabled { background: #ccc; cursor: not-allowed; }",

    /* ---- Settings Panel ---- */
    ".settings-panel {",
    "  padding: 14px 16px; border-top: 1px solid #eaeaea;",
    "  background: #fafafa; display: none;",
    "}",
    ".settings-panel.open { display: block; }",
    ".settings-panel label {",
    "  font-size: 11px; font-weight: 500; color: #666;",
    "  display: block; margin-bottom: 6px; text-transform: uppercase;",
    "  letter-spacing: .04em;",
    "}",
    ".settings-row { display: flex; gap: 8px; margin-bottom: 8px; }",
    ".settings-panel input {",
    "  flex: 1; border: 1px solid #eaeaea; border-radius: 6px;",
    "  padding: 7px 10px; font-size: 12px; outline: none;",
    "  font-family: 'SF Mono', SFMono-Regular, Menlo, monospace; color: #000;",
    "}",
    ".settings-panel input:focus { border-color: #000; }",
    ".settings-btn {",
    "  background: #000; border: none; color: #fff;",
    "  padding: 7px 14px; border-radius: 6px; cursor: pointer;",
    "  font-size: 12px; font-weight: 500; white-space: nowrap;",
    "  transition: background .12s;",
    "}",
    ".settings-btn:hover { background: #333; }",
    ".settings-header {",
    "  display: flex; justify-content: space-between; align-items: center;",
    "  margin-bottom: 6px;",
    "}",
    ".settings-header label { margin-bottom: 0; }",
    ".revert-btn {",
    "  background: #dc2626; border: none; color: #fff;",
    "  padding: 4px 12px; border-radius: 5px; font-size: 11px;",
    "  font-weight: 500; cursor: pointer; transition: background .12s;",
    "  font-family: inherit;",
    "}",
    ".revert-btn:hover { background: #b91c1c; }",
    ".share-link {",
    "  font-size: 11px; color: #999; margin-top: 6px; word-break: break-all;",
    "}",
    ".share-link a { color: #000; text-decoration: none; }",
    ".share-link a:hover { text-decoration: underline; }",

    /* ---- Welcome ---- */
    ".welcome-msg { text-align: center; padding: 28px 20px; color: #666; }",
    ".welcome-msg h4 {",
    "  font-size: 14px; font-weight: 500; color: #000;",
    "  margin-bottom: 4px; letter-spacing: -0.01em;",
    "}",
    ".welcome-msg p { font-size: 13px; line-height: 1.5; color: #666; }",
    ".examples { margin-top: 14px; display: flex; flex-direction: column; gap: 6px; }",
    ".example-btn {",
    "  background: #fff; border: 1px solid #eaeaea; border-radius: 8px;",
    "  padding: 9px 12px; font-size: 12.5px; color: #000; cursor: pointer;",
    "  text-align: left; transition: background .12s, border-color .12s;",
    "  font-family: inherit;",
    "}",
    ".example-btn:hover { background: #fafafa; border-color: #000; }",
  ].join("\n");

  // ============================================================
  //  BUILD WIDGET
  // ============================================================
  function createWidget() {
    var host = document.createElement("div");
    host.id = "remixer-host";
    host.style.cssText =
      "position:fixed;bottom:0;right:0;z-index:2147483647;" +
      "font-family:Inter,-apple-system,BlinkMacSystemFont,sans-serif;";
    document.body.appendChild(host);

    shadowRoot = host.attachShadow({ mode: "open" });

    var styleEl = document.createElement("style");
    styleEl.textContent = WIDGET_CSS;
    shadowRoot.appendChild(styleEl);

    // ---- FAB ----
    var fab = document.createElement("button");
    fab.className = "fab";
    fab.setAttribute("aria-label", "Personalise this website");
    fab.innerHTML = IC_SPARKLE;
    fab.addEventListener("click", toggleChat);
    shadowRoot.appendChild(fab);

    // ---- Chat Panel ----
    chatPanel = document.createElement("div");
    chatPanel.className = "chat-panel";

    // Header
    var header = document.createElement("div");
    header.className = "chat-header";
    header.innerHTML =
      '<div class="chat-header-left">' +
      "<h3>personalisable.com</h3>" +
      "</div>" +
      '<div class="chat-header-actions">' +
      '<button class="hdr-btn inspect-btn" title="Element Inspector">' +
      IC_CURSOR +
      "</button>" +
      '<button class="hdr-btn gear-btn" title="Settings">' +
      IC_SETTINGS +
      "</button>" +
      '<button class="hdr-btn close-btn" title="Close">' +
      IC_CLOSE +
      "</button>" +
      "</div>";
    chatPanel.appendChild(header);

    // Settings panel
    var settingsPanel = document.createElement("div");
    settingsPanel.className = "settings-panel";
    var shareUrl = buildShareUrl();
    settingsPanel.innerHTML =
      '<div class="settings-header">' +
      "<label>Load by ID</label>" +
      '<button class="revert-btn">Revert</button>' +
      "</div>" +
      '<div class="settings-row">' +
      '<input type="text" placeholder="Enter p_id\u2026" class="pid-input" />' +
      '<button class="settings-btn load-pid-btn">Load</button>' +
      "</div>" +
      '<div class="share-link">Share: <a href="' +
      shareUrl +
      '" target="_blank" class="share-url">' +
      (shareUrl || "No changes saved yet") +
      "</a></div>";
    chatPanel.appendChild(settingsPanel);

    // Messages container
    messagesContainer = document.createElement("div");
    messagesContainer.className = "messages";

    var welcome = document.createElement("div");
    welcome.className = "welcome-msg";
    welcome.innerHTML =
      "<h4>Personalise this website</h4>" +
      "<p>Describe how you\u2019d like to restyle this site, or select an element first.</p>" +
      '<div class="examples">' +
      '<button class="example-btn">Make the background dark with light text</button>' +
      '<button class="example-btn">Change the header to a gradient</button>' +
      '<button class="example-btn">Make all fonts larger and rounder</button>' +
      "</div>";
    messagesContainer.appendChild(welcome);
    chatPanel.appendChild(messagesContainer);

    // Input area: column (context-stage + input) + button at right
    var inputArea = document.createElement("div");
    inputArea.className = "chat-input-area";
    var inputColumn = document.createElement("div");
    inputColumn.className = "chat-input-column";
    contextStageEl = document.createElement("div");
    contextStageEl.className = "context-stage";
    inputColumn.appendChild(contextStageEl);
    var msgInputEl = document.createElement("input");
    msgInputEl.type = "text";
    msgInputEl.placeholder = "Ask AI to personalize\u2026";
    msgInputEl.className = "msg-input";
    var sendBtnEl = document.createElement("button");
    sendBtnEl.className = "send-btn";
    sendBtnEl.innerHTML = IC_SEND;
    inputColumn.appendChild(msgInputEl);
    inputArea.appendChild(inputColumn);
    inputArea.appendChild(sendBtnEl);
    chatPanel.appendChild(inputArea);

    shadowRoot.appendChild(chatPanel);

    // ---- Event Listeners ----
    inspectBtn = header.querySelector(".inspect-btn");
    inspectBtn.addEventListener("click", function () {
      toggleInspecting();
    });

    header.querySelector(".close-btn").addEventListener("click", toggleChat);
    header.querySelector(".gear-btn").addEventListener("click", function () {
      isSettingsOpen = !isSettingsOpen;
      settingsPanel.classList.toggle("open", isSettingsOpen);
    });

    sendBtnEl.addEventListener("click", function () {
      sendMessage(msgInputEl, sendBtnEl);
    });
    msgInputEl.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage(msgInputEl, sendBtnEl);
      }
    });

    settingsPanel
      .querySelector(".load-pid-btn")
      .addEventListener("click", async function () {
        var input = settingsPanel.querySelector(".pid-input");
        var newPId = input.value.trim();
        if (!newPId) return;
        await loadPersonalization(newPId);
        input.value = "";
        isSettingsOpen = false;
        settingsPanel.classList.remove("open");
      });

    settingsPanel
      .querySelector(".revert-btn")
      .addEventListener("click", function () {
        revertPersonalization();
      });

    var exBtns = welcome.querySelectorAll(".example-btn");
    for (var i = 0; i < exBtns.length; i++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          msgInputEl.value = btn.textContent;
          sendMessage(msgInputEl, sendBtnEl);
        });
      })(exBtns[i]);
    }
  }

  // ============================================================
  //  REVERT (local only — does NOT delete from Supabase)
  // ============================================================
  function revertPersonalization() {
    localStorage.removeItem(LS_PID_KEY);
    localStorage.removeItem(LS_CSS_KEY);
    localStorage.removeItem(LS_HISTORY_KEY);

    var styleEl = document.getElementById("remixer-style");
    if (styleEl) styleEl.remove();

    var url = new URL(window.location.href);
    url.searchParams.delete("p_id");
    window.history.replaceState({}, "", url.toString());

    window.location.reload();
  }

  // ============================================================
  //  HELPERS
  // ============================================================
  function buildShareUrl() {
    if (!pId) return "";
    return window.location.origin + window.location.pathname + "?p_id=" + pId;
  }

  function toggleChat() {
    isOpen = !isOpen;
    if (chatPanel) chatPanel.classList.toggle("open", isOpen);
  }

  function addMessageToUI(role, content, cssClass) {
    if (!messagesContainer) return null;
    var welcome = messagesContainer.querySelector(".welcome-msg");
    if (welcome && role === "user") welcome.remove();

    var msg = document.createElement("div");
    msg.className = "msg " + (cssClass || role);
    msg.textContent = content;
    messagesContainer.appendChild(msg);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    return msg;
  }

  /** Success message: Code block first, then comment text */
  function addSuccessToUI(commentText, rulesText) {
    if (!messagesContainer) return;
    var msg = document.createElement("div");
    msg.className = "msg success";

    var html =
      '<details class="code-details">' +
      "<summary>" +
      IC_CODE +
      " Code</summary>" +
      '<pre class="code-block">' +
      escapeHtml(rulesText) +
      "</pre>" +
      "</details>";

    if (commentText) {
      html += '<div class="comment-text">' + escapeHtml(commentText) + "</div>";
    }

    msg.innerHTML = html;
    messagesContainer.appendChild(msg);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  /** Context attachment block shown above user message */
  function addContextAttachmentToUI(label) {
    if (!messagesContainer) return;
    var el = document.createElement("div");
    el.className = "context-attachment";
    el.innerHTML =
      IC_CODE + " <span>Attached: &lt;" + escapeHtml(label) + "&gt;</span>";
    messagesContainer.appendChild(el);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  function showTyping() {
    var el = document.createElement("div");
    el.className = "typing";
    el.innerHTML = "<span></span><span></span><span></span>";
    messagesContainer.appendChild(el);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    return el;
  }

  function updateShareLink() {
    if (!shadowRoot || !pId) return;
    var shareUrl = buildShareUrl();
    var a = shadowRoot.querySelector(".share-url");
    if (a) {
      a.href = shareUrl;
      a.textContent = shareUrl;
    }
  }

  // ============================================================
  //  SEND MESSAGE
  // ============================================================
  async function sendMessage(inputEl, sendBtn) {
    var text = inputEl.value.trim();
    if (!text || isSending) return;
    inputEl.value = "";
    isSending = true;

    // Capture and clear selected context
    var focusedHtml = selectedContext ? selectedContext.html : null;
    var contextLabel = selectedContext ? selectedContext.label : null;

    if (contextLabel) {
      addContextAttachmentToUI(contextLabel);
    }
    clearSelectedContext();

    addMessageToUI("user", text);
    chatMessages.push({ role: "user", content: text });

    var typingEl = showTyping();
    if (sendBtn) sendBtn.disabled = true;

    try {
      var contextHtml = scrapePageContext();
      var response = await Api.streamChat(
        chatMessages,
        contextHtml,
        currentCSS,
        focusedHtml,
      );

      if (!response.ok) {
        throw new Error("API error: " + response.status);
      }

      var reader = response.body.getReader();
      var decoder = new TextDecoder();
      var fullText = "";

      while (true) {
        var chunk = await reader.read();
        if (chunk.done) break;
        fullText += decoder.decode(chunk.value, { stream: true });
      }

      if (typingEl && typingEl.parentNode) typingEl.remove();

      var parseResult = parseAndApplyResponse(fullText);

      if (parseResult) {
        var commentText = parseResult.comments.join(" ") || "";
        var rulesText = parseResult.rules.join("\n");
        addSuccessToUI(commentText, rulesText);
        // Store the comment (human-readable) in chat history for context
        chatMessages.push({
          role: "assistant",
          content: commentText || rulesText,
        });
        Api.savePersonalization(pId, currentCSS, chatMessages);
        updateShareLink();
      } else {
        addMessageToUI("assistant", fullText);
        chatMessages.push({ role: "assistant", content: fullText });
      }
    } catch (err) {
      if (typingEl && typingEl.parentNode) typingEl.remove();
      addMessageToUI(
        "assistant",
        "Error: " +
          (err.message || "Something went wrong") +
          ". Please try again.",
        "error",
      );
      console.error("[Remixer] Chat error:", err);
    } finally {
      isSending = false;
      if (sendBtn) sendBtn.disabled = false;
      if (shadowRoot) {
        var inp = shadowRoot.querySelector(".msg-input");
        if (inp) inp.focus();
      }
    }
  }

  // ============================================================
  //  LOAD PERSONALIZATION
  // ============================================================
  async function loadPersonalization(targetPId) {
    showOverlay();
    try {
      var data = await Api.getPersonalization(targetPId);
      if (data && data.css) {
        pId = targetPId;
        Store.setPId(pId);
        setFullCSS(data.css);
        if (data.chat_history && Array.isArray(data.chat_history)) {
          chatMessages = data.chat_history;
          Store.setHistory(chatMessages);
          rebuildChatUI();
        }
        setUrlParam("p_id", pId);
        updateShareLink();
        addMessageToUI("system", "Loaded personalization: " + pId, "system");
      } else {
        addMessageToUI(
          "system",
          "No personalization found for: " + targetPId,
          "error",
        );
      }
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (_e) {
      addMessageToUI("system", "Failed to load personalization.", "error");
    } finally {
      hideOverlay();
    }
  }

  function rebuildChatUI() {
    if (!messagesContainer) return;
    messagesContainer.innerHTML = "";

    for (var i = 0; i < chatMessages.length; i++) {
      var m = chatMessages[i];
      if (m.role === "user") {
        addMessageToUI("user", m.content);
      } else if (m.role === "assistant") {
        try {
          // Try parsing as JSON (old format stored raw JSON)
          var parsed = JSON.parse(m.content);
          var changes = Array.isArray(parsed) ? parsed : [parsed];
          if (changes[0] && changes[0].target) {
            var comments = changes
              .map(function (c) {
                return c.comment || "";
              })
              .filter(Boolean);
            var rules = changes.map(function (c) {
              return c.target + " { " + c.result + " }";
            });
            addSuccessToUI(comments.join(" "), rules.join("\n"));
          } else {
            addMessageToUI("assistant", m.content);
          }
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
        } catch (_e) {
          // Not JSON — plain comment text or conversational reply
          addMessageToUI("assistant", m.content);
        }
      }
    }
  }

  // ============================================================
  //  INITIALIZATION
  // ============================================================
  async function init() {
    var urlPId = getUrlParam("p_id");
    var localPId = Store.getPId();

    if (urlPId && urlPId !== localPId) {
      pId = urlPId;
      Store.setPId(pId);
      createWidget();
      await loadPersonalization(pId);
    } else if (urlPId && urlPId === localPId) {
      pId = localPId;
      currentCSS = Store.getCSS();
      chatMessages = Store.getHistory();
      applyCSS(currentCSS);
      createWidget();
      rebuildChatUI();
      updateShareLink();
      backgroundSync();
    } else if (!urlPId && localPId) {
      pId = localPId;
      currentCSS = Store.getCSS();
      chatMessages = Store.getHistory();
      applyCSS(currentCSS);
      setUrlParam("p_id", pId);
      createWidget();
      rebuildChatUI();
      updateShareLink();
      backgroundSync();
    } else {
      pId = generatePId();
      Store.setPId(pId);
      createWidget();
      updateShareLink();
    }
  }

  function backgroundSync() {
    Api.getPersonalization(pId).then(function (data) {
      if (data && data.css && data.css !== currentCSS) {
        setFullCSS(data.css);
        if (data.chat_history && Array.isArray(data.chat_history)) {
          chatMessages = data.chat_history;
          Store.setHistory(chatMessages);
          rebuildChatUI();
        }
      }
    });
  }

  // ---- Kick off ----
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
