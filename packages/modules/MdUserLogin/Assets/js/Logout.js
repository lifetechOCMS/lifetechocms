// MdUserLogin/Assets/js/Logout.js
(function () {
  "use strict";

  const core = window.MD_USER_LOGIN;
  if (!core) {
    console.error("MdUserLogin: UserAuthCore.js must be loaded before Logout.js");
    return;
  }

  function init() {
    const cfg = core.getConfig();
    const root = document.getElementById("md-logout-section");
    const userDetailsKey = root?.dataset.userDetailsKey || "userDetails";
    const siteInfoKey = root?.dataset.siteInfoKey || "siteInfo";

    function notifyAndRedirect(title, text, icon) {
      if (typeof Swal !== "undefined") {
        Swal.fire(title, text, icon).then(function () {
          window.location.href = `${cfg.siteHostAddress}/sign-in`;
        });
      } else {
        window.location.href = `${cfg.siteHostAddress}/sign-in`;
      }
    }

    async function logout() {
      try {
        const responseRecord = await core.request("/users/logout", {
          method: "POST",
          auth: true,
          body: { token: cfg.token },
        });
        const { responseResult, responseCategory } = responseRecord || {};

        if (Number(responseCategory) === 200) {
          if (cfg.tokenName) localStorage.removeItem(cfg.tokenName);
          localStorage.removeItem(userDetailsKey);
          localStorage.removeItem(siteInfoKey);
          notifyAndRedirect("Bravo!!", `${responseResult}`, "success");
        } else {
          notifyAndRedirect("Notice!!!", `${responseResult}`, "warning");
        }
      } catch (error) {
        console.error(error);
        notifyAndRedirect("Error", "Unable to complete logout. Please try again.", "error");
      }
    }

    if (cfg.token) {
      logout();
    } else {
      notifyAndRedirect("Notice!!", "Invalid Token", "warning");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
