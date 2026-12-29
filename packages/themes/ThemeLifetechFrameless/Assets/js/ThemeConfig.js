(function () {
  const ltCfg = window.LT_CONFIG || {};

  window.LT_THEME = window.LT_THEME || {};
  window.LT_THEME.config = {
    baseUrl: String(ltCfg.baseUrl || "").replace(/\/+$/, ""),
    siteHostAddress: String(ltCfg.siteHostAddress || "").replace(/\/+$/, ""),
    tokenName: String(ltCfg.tokenName || ""),
    csrfToken: String(ltCfg.csrfTokenValue || ""),
    packages: ["Module", "Theme", "Plugin"],
    liliStatus: "pending",
  };

  window.LT_THEME.escapeHtml = (str) =>
    String(str ?? "").replace(
      /[&<>"']/g,
      (ch) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[ch],
    );

  window.LT_THEME.setButtonLoading = (btn, loading, label) => {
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
        window.LT_THEME.escapeHtml(label || "Loading...");
    } else {
      btn.disabled = false;
      if (btn.dataset.ltOrigHtml) {
        btn.innerHTML = btn.dataset.ltOrigHtml;
        delete btn.dataset.ltOrigHtml;
      }
    }
  };

  window.LT_THEME.modules = window.LT_THEME.modules || {};

})();
