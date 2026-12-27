/* PlgLtThemeMode/Services/theme-mode.js */
(function () {
  var STORAGE_KEY = "lt_theme_mode";
  var root = document.documentElement;

  function getDefaultMode() {
    var meta = document.querySelector('meta[name="lt-default-theme"]');
    var val = meta ? String(meta.getAttribute("content") || "").toLowerCase() : "";
    if (val === "light" || val === "dark") return val;
    return "dark";
  }

  function resolveInitialMode() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "light" || saved === "dark") return saved;
    } catch (_) {
      // Ignore storage restrictions
    }
    return getDefaultMode();
  }

  function applyMode(mode, persist) {
    var normalized = mode === "light" ? "light" : "dark";
    var isDark = normalized === "dark";

    root.classList.toggle("dark", isDark);
    root.setAttribute("data-theme", normalized);

    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, normalized);
      } catch (_) {
        // Ignore storage restrictions
      }
    }

    document.querySelectorAll("[data-lt-theme-toggle]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(isDark));
      btn.setAttribute("data-lt-current-theme", normalized);
    });

    try {
      window.dispatchEvent(
        new CustomEvent("lt:themechange", { detail: { mode: normalized } }),
      );
    } catch (_) {
      // Ignore CustomEvent issues in legacy environments
    }

    return normalized;
  }

  function bindToggles() {
    var current = root.getAttribute("data-theme") || resolveInitialMode();
    document.querySelectorAll("[data-lt-theme-toggle]").forEach(function (btn) {
      if (btn.dataset.ltThemeBound === "true") return;
      btn.dataset.ltThemeBound = "true";
      btn.setAttribute("aria-pressed", String(current === "dark"));
      btn.setAttribute("data-lt-current-theme", current);
      btn.addEventListener("click", function () {
        window.LT_THEME.toggle();
      });
    });
  }

  // Apply immediately in <head> to prevent Flash of Unstyled/Wrong Theme (FOUC)
  applyMode(resolveInitialMode(), false);

  window.LT_THEME = {
    get: function () {
      return root.getAttribute("data-theme") || resolveInitialMode();
    },
    set: function (mode) {
      return applyMode(mode, true);
    },
    toggle: function () {
      var next = this.get() === "dark" ? "light" : "dark";
      return applyMode(next, true);
    },
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindToggles);
  } else {
    bindToggles();
  }
})();
