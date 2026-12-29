/* PlgLtLoader - Declarative Hydration, Overlay & Button Loader Helper */
(function () {
  const PRESET_CLASSES = {
    lg: "lt-loader-lg",
    md: "lt-loader-md",
    sm: "lt-loader-sm",
    btn: "lt-loader-btn",
  };

  function escapeHtml(str) {
    return String(str ?? "").replace(
      /[&<>"']/g,
      (ch) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[ch]
    );
  }

  function resolveElement(target) {
    if (!target) return null;
    if (typeof target === "string") return document.querySelector(target);
    return target instanceof Element ? target : null;
  }

  function buildSvgMarkup(size = "lg", ariaLabel = "Loading") {
    const key = String(size || "lg").trim();
    const presetClass = PRESET_CLASSES[key] || "";
    const inlineSize =
      !presetClass && key
        ? ` style="width:${escapeHtml(key)};height:${escapeHtml(key)};"`
        : "";
    const isHidden = key === "btn" || !ariaLabel;
    const roleAttr = isHidden
      ? ' aria-hidden="true"'
      : ` role="status" aria-label="${escapeHtml(ariaLabel)}"`;

    return `<span class="lt-loader ${presetClass}"${inlineSize}${roleAttr}><svg viewBox="275 265 474 495" fill="none" xmlns="http://www.w3.org/2000/svg"><path class="p s outer ot" d="M359 384 L512 296 L665 384" stroke="currentColor" stroke-width="27" stroke-linejoin="miter" pathLength="100"/><path class="p s outer ol" d="M313 434 C298 552 356 668 470 717" stroke="currentColor" stroke-width="27" pathLength="100"/><path class="p s outer or" d="M711 434 C726 552 668 668 554 717" stroke="currentColor" stroke-width="27" pathLength="100"/><path class="p s inner it" d="M415 417 L512 361 L609 417" stroke="currentColor" stroke-width="27" stroke-linejoin="miter" pathLength="100"/><path class="p s inner il" d="M374 445 C364 525 396 608 467 654" stroke="currentColor" stroke-width="27" pathLength="100"/><path class="p s inner ir" d="M650 445 C660 525 628 608 557 654" stroke="currentColor" stroke-width="27" pathLength="100"/><path class="p s spoke sl" d="M429 472 L303 399" stroke="currentColor" stroke-width="27" pathLength="100"/><path class="p s spoke sr" d="M595 472 L721 399" stroke="currentColor" stroke-width="27" pathLength="100"/><path class="p s spoke sb" d="M512 601 L512 733" stroke="currentColor" stroke-width="27" pathLength="100"/><path class="p s shield" d="M512 423 L595 472 V500 C595 550 556 586 512 601 C468 586 429 550 429 500 V472 Z" stroke="currentColor" stroke-width="27" stroke-linejoin="miter" pathLength="100"/><path class="p core" d="M490 478 H511 V528 H542 V546 H490 Z" fill="currentColor"/></svg></span>`;
  }

  function mount(target, options = {}) {
    const el = resolveElement(target);
    if (!el) return null;
    const size = options.size || el.dataset.ltLoader || "md";
    const text = options.text !== undefined ? options.text : el.dataset.ltText || "";
    const aria = options.ariaLabel || text || "Loading";

    if (text) {
      el.innerHTML = `<div class="lt-loader-inline-wrap">${buildSvgMarkup(size, aria)}<p class="lt-loader-label">${escapeHtml(text)}</p></div>`;
    } else {
      el.innerHTML = buildSvgMarkup(size, aria);
    }
    el.dataset.ltLoaderHydrated = "true";
    return el;
  }

  function hydrate(root = document) {
    if (!root || typeof root.querySelectorAll !== "function") return;
    root.querySelectorAll("[data-lt-loader]").forEach((el) => {
      if (el.dataset.ltLoaderHydrated === "true") return;
      mount(el);
    });
  }

  let overlayCount = 0;

  function ensureOverlay() {
    let overlay = document.getElementById("lt-global-loader-overlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "lt-global-loader-overlay";
      overlay.className = "lt-loader-overlay";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.setAttribute("aria-label", "Loading");
      overlay.innerHTML = `<div class="lt-loader-card">${buildSvgMarkup("lg", "Loading")}<p class="lt-loader-label" id="lt-global-loader-text">Loading...</p></div>`;
      document.body.appendChild(overlay);
    }
    return overlay;
  }

  function open(message = "Loading...") {
    if (!document.body) return;
    overlayCount++;
    const overlay = ensureOverlay();
    const textEl = document.getElementById("lt-global-loader-text");
    if (textEl) {
      const hasMsg = message !== null && message !== "";
      textEl.textContent = hasMsg ? String(message) : "";
      textEl.style.display = hasMsg ? "" : "none";
    }
    overlay.classList.add("is-open");
  }

  function close(force = false) {
    overlayCount = force ? 0 : Math.max(0, overlayCount - 1);
    if (overlayCount === 0) {
      const overlay = document.getElementById("lt-global-loader-overlay");
      overlay?.classList.remove("is-open");
    }
  }

  function button(btnOrSelector, loading, loadingText = "") {
    const btn = resolveElement(btnOrSelector);
    if (!btn) return null;

    if (loading) {
      if (!btn.dataset.ltBtnLoading) {
        btn._ltOrigHtml = btn.innerHTML;
        btn._ltOrigDisabled = btn.disabled;
        btn.dataset.ltBtnLoading = "true";
      }
      btn.disabled = true;
      btn.innerHTML = `<span style="display:inline-flex;align-items:center;justify-content:center;gap:0.5rem;">${buildSvgMarkup("btn", "")}${loadingText ? `<span>${escapeHtml(loadingText)}</span>` : ""}</span>`;
    } else if (btn.dataset.ltBtnLoading) {
      btn.innerHTML = btn._ltOrigHtml ?? btn.innerHTML;
      btn.disabled = Boolean(btn._ltOrigDisabled);
      delete btn._ltOrigHtml;
      delete btn._ltOrigDisabled;
      delete btn.dataset.ltBtnLoading;
    }
    return btn;
  }

  function bindLegacy() {
    window.fx_lifetech_button_loader_open = (msg) => open(msg || "Loading...");
    window.fx_lifetech_button_loader_close = () => close(false);
  }

  const api = {
    svg: buildSvgMarkup,
    mount,
    hydrate,
    open,
    show: open,
    close,
    hide: close,
    button,
    bindLegacy,
  };

  window.LtLoader = api;

  if (typeof window.fx_lifetech_button_loader_open !== "function") {
    window.fx_lifetech_button_loader_open = (msg) => open(msg || "Loading...");
  }
  if (typeof window.fx_lifetech_button_loader_close !== "function") {
    window.fx_lifetech_button_loader_close = () => close(false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => hydrate(document));
  } else {
    hydrate(document);
  }
})();
