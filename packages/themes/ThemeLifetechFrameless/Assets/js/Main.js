(function () {
  function bootThemeLifeTech() {
    if (window.LtLoader && typeof window.LtLoader.bindLegacy === "function") {
      window.LtLoader.bindLegacy();
    }
    const modules = window.LT_THEME?.modules || {};
    const order = [
      "navigation",
      "animations",
      "services",
      "team",
      "contributors",
      "builder",
      "apiWorkbench",
      "auth",
      "forgotPassword",
      "logout",
    ];

    order.forEach((name) => {
      if (typeof modules[name] === "function") {
        modules[name]();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootThemeLifeTech);
  } else {
    bootThemeLifeTech();
  }

})();
