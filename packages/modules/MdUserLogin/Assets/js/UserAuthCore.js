// MdUserLogin/Assets/js/UserAuthCore.js
(function () {
  "use strict";

  const core = (window.MD_USER_LOGIN = window.MD_USER_LOGIN || {});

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

  function getConfig() {
    const cfg = window.LT_CONFIG || {};
    const baseUrl = String(cfg.baseUrl || "").replace(/\/+$/, "");
    const siteHostAddress = String(cfg.siteHostAddress || "").replace(/\/+$/, "");
    const csrfToken = String(cfg.csrfTokenValue || "");
    const tokenName = String(cfg.tokenName || "");
    const token = String(
      cfg.token || (tokenName ? localStorage.getItem(tokenName) : "") || ""
    );
    return { baseUrl, siteHostAddress, csrfToken, tokenName, token };
  }

  async function request(path, options = {}) {
    const cfg = getConfig();
    const url = /^https?:\/\//i.test(path)
      ? path
      : `${cfg.baseUrl}${path.startsWith("/") ? path : `/${path}`}`;

    const method = String(options.method || "GET").toUpperCase();
    const headers = {
      Accept: "application/json",
      ...(options.headers || {}),
    };

    const csrfValue =
      typeof options.csrf === "string"
        ? options.csrf
        : options.useCsrf
          ? cfg.csrfToken
          : "";
    if (csrfValue && !headers["X-CSRF-TOKEN"]) {
      headers["X-CSRF-TOKEN"] = csrfValue;
    }

    if (options.auth && cfg.token && !headers.Authorization) {
      headers.Authorization = `Bearer ${cfg.token}`;
    }

    let body = options.body;
    if (body !== undefined && body !== null && !(body instanceof FormData) && typeof body !== "string") {
      if (!headers["Content-Type"]) {
        headers["Content-Type"] = "application/json";
      }
      body = JSON.stringify(body);
    }

    const controller = options.timeout ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), options.timeout) : null;

    try {
      const fetchOpts = {
        method,
        credentials: "same-origin",
        headers,
      };
      if (body !== undefined && body !== null && method !== "GET" && method !== "HEAD") {
        fetchOpts.body = body;
      }
      if (controller) {
        fetchOpts.signal = controller.signal;
      }

      const res = await fetch(url, fetchOpts);
      if (options.checkOk && !res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      return await res.json().catch(() => ({}));
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  }

  function showSnackbar(message, color = "green", elId = "snackbar") {
    const snackbar = document.getElementById(elId);
    if (!snackbar) return;

    const bg =
      color === "green"
        ? "bg-emerald-600"
        : color === "yellow"
          ? "bg-amber-600"
          : "bg-rose-600";

    snackbar.textContent = message;
    snackbar.className = `fixed top-6 left-1/2 -translate-x-1/2 z-[80] px-5 py-3 rounded-xl shadow-2xl text-white text-xs font-mono transition-all duration-300 flex items-center gap-2 ${bg}`;

    const icon = document.createElement("i");
    icon.className = `fa-solid ${color === "green" ? "fa-circle-check" : "fa-circle-exclamation"}`;
    snackbar.prepend(icon);
    snackbar.classList.remove("hidden");

    const hideTime = color === "green" ? 2000 : 3200;
    setTimeout(() => {
      snackbar.classList.add("hidden");
    }, hideTime);
  }

  function togglePasswordField(inputOrId, btn) {
    const input =
      typeof inputOrId === "string" ? document.getElementById(inputOrId) : inputOrId;
    if (!input) return;

    const show = input.type === "password";
    input.type = show ? "text" : "password";

    const icon = btn?.querySelector("i");
    if (icon) {
      icon.classList.toggle("fa-eye", !show);
      icon.classList.toggle("fa-eye-slash", show);
    }
  }

  function setButtonLoading(btn, loading, label) {
    if (!btn) return;
    if (window.LtLoader && typeof window.LtLoader.button === "function") {
      window.LtLoader.button(btn, loading, label);
      return;
    }

    if (loading) {
      if (!btn.dataset.ltOrigHtml) {
        btn.dataset.ltOrigHtml = btn.innerHTML;
      }
      btn.disabled = true;
      btn.innerHTML =
        '<i class="fa-solid fa-spinner fa-spin mr-2"></i>' +
        escapeHtml(label || "Loading...");
    } else {
      btn.disabled = false;
      if (btn.dataset.ltOrigHtml) {
        btn.innerHTML = btn.dataset.ltOrigHtml;
        delete btn.dataset.ltOrigHtml;
      }
    }
  }

  core.escapeHtml = escapeHtml;
  core.getConfig = getConfig;
  core.request = request;
  core.showSnackbar = showSnackbar;
  core.togglePasswordField = togglePasswordField;
  core.setButtonLoading = setButtonLoading;

  // Backward-compatible global for inline onclick handlers (e.g. ChangePassword.html)
  window.togglePasswordVisibility = togglePasswordField;
})();
