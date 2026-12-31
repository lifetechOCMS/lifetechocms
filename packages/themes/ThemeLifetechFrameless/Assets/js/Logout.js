// ThemeLifetechFrameless/Assets/js/Logout.js
(function () {
  const theme = (window.LT_THEME = window.LT_THEME || {});
  theme.modules = theme.modules || {};

  theme.modules.logout = function () {
    const root = document.getElementById("lt-logout-section");
    if (!root) return;

    // Use single config source from window.LT_THEME.config (fed by LtJsConfig.php)
    const themeCfg = theme.config || {};
    const { ltSecureFetch, buildApiUrl, TokenManager } = theme.api || {};
    const siteHostAddress = themeCfg.siteHostAddress || "";
    const getTokenNameNew = themeCfg.tokenName || "";
    const LWTOKEN =
      TokenManager?.getCachedToken() ||
      window.LT_CONFIG?.token ||
      (getTokenNameNew ? localStorage.getItem(getTokenNameNew) : "") ||
      "";

    const userDetailsKey = root.dataset.userDetailsKey || "userDetails";
    const siteInfoKey = root.dataset.siteInfoKey || "siteInfo";

    async function logout() {
      try {
        const res = await ltSecureFetch(
          buildApiUrl("/users/logout"),
          {
            method: "POST",
            timeout: 15000,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token: LWTOKEN }),
          },
          true,
        );

        const responseRecord = await res.json();
        const { responseResult, responseCategory } = responseRecord || {};

        if (responseCategory === 200) {
          TokenManager?.clearToken();
          localStorage.removeItem(userDetailsKey);
          localStorage.removeItem(siteInfoKey);

          Swal.fire("Bravo!!", `${responseResult}`, "success").then(function () {
            window.location.href = `${siteHostAddress}/sign-in`;
          });
        } else {
          Swal.fire("Notice!!!", `${responseResult}`, "warning").then(function () {
            window.location.href = `${siteHostAddress}/sign-in`;
          });
        }
      } catch (error) {
        console.error(error);
        Swal.fire("Error", "Unable to complete logout. Please try again.", "error");
      }
    }

    if (LWTOKEN) {
      logout();
    } else {
      Swal.fire("Notice!!", "Invalid Token", "success").then(function () {
        window.location.href = `${siteHostAddress}/sign-in`;
      });
    }
  };
})();
