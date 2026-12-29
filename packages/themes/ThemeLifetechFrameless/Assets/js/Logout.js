// ThemeLifetechFrameless/Assets/js/Logout.js
(function () {
  const theme = (window.LT_THEME = window.LT_THEME || {});
  theme.modules = theme.modules || {};

  theme.modules.logout = function () {
    const root = document.getElementById("lt-logout-section");
    if (!root) return;

    // Use single config source from window.LT_THEME.config (fed by LtJsConfig.php)
    const themeCfg = theme.config || {};
    const BASEURL = themeCfg.baseUrl || "";
    const siteHostAddress = themeCfg.siteHostAddress || "";
    const getTokenNameNew = themeCfg.tokenName || "";
    const LWTOKEN =
      window.LT_CONFIG?.token ||
      (getTokenNameNew ? localStorage.getItem(getTokenNameNew) : "") ||
      "";

    const userDetailsKey = root.dataset.userDetailsKey || "userDetails";
    const siteInfoKey = root.dataset.siteInfoKey || "siteInfo";

    async function logout() {
      try {
        const res = await fetch(`${BASEURL}/users/logout`, {
          method: "POST",
          credentials: "same-origin",
          headers: {
            Authorization: `Bearer ${LWTOKEN}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ token: LWTOKEN }),
        });

        const responseRecord = await res.json();
        const { responseResult, responseCategory } = responseRecord || {};

        if (responseCategory === 200) {
          if (getTokenNameNew) localStorage.removeItem(getTokenNameNew);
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
