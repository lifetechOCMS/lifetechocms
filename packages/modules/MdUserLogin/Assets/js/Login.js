// MdUserLogin/Assets/js/Login.js
(function () {
  "use strict";

  const core = window.MD_USER_LOGIN;
  if (!core) {
    console.error("MdUserLogin: UserAuthCore.js must be loaded before Login.js");
    return;
  }

  const state = {
    form: { username: "", password: "", rememberMe: false },
    loading: false,
  };

  const elements = {
    loginForm: document.getElementById("loginForm"),
    username: document.getElementById("username"),
    password: document.getElementById("password"),
    rememberMe: document.getElementById("rememberMe"),
    togglePassword: document.getElementById("togglePassword"),
    submitBtn: document.getElementById("submitBtn"),
  };

  function init() {
    const cfg = core.getConfig();
    const rememberedUsername = localStorage.getItem("lifetechRememberedUsername");
    if (rememberedUsername && elements.username) {
      state.form.username = rememberedUsername;
      state.form.rememberMe = true;
      elements.username.value = rememberedUsername;
      if (elements.rememberMe) elements.rememberMe.checked = true;
    }

    elements.togglePassword?.addEventListener("click", () => {
      core.togglePasswordField(elements.password, elements.togglePassword);
    });

    elements.loginForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      state.form.username = elements.username.value.trim();
      state.form.password = elements.password.value;
      state.form.rememberMe = Boolean(elements.rememberMe?.checked);

      core.setButtonLoading(elements.submitBtn, true, "Logging in...");

      const csrfInput = elements.loginForm.querySelector('input[name="_csrf_token"]');
      const finalCsrf = cfg.csrfToken || csrfInput?.value || "";
      const payload = {
        _csrf_token: finalCsrf,
        username: state.form.username,
        password: state.form.password,
      };

      try {
        const data = await core.request("/users/login", {
          method: "POST",
          csrf: finalCsrf,
          body: payload,
        });
        const { responseData, responseCategory, responseResult } = data || {};

        if (String(responseCategory) === "200") {
          core.showSnackbar("Login Successfully", "green");
          if (cfg.tokenName && responseData?.[cfg.tokenName]) {
            localStorage.setItem(cfg.tokenName, responseData[cfg.tokenName]);
          }
          if (state.form.rememberMe) {
            localStorage.setItem("lifetechRememberedUsername", state.form.username);
          } else {
            localStorage.removeItem("lifetechRememberedUsername");
          }
          localStorage.removeItem("siteInfo");
          setTimeout(() => {
            window.location.href = `${cfg.siteHostAddress}/user-dashboard`;
          }, 1000);
        } else {
          core.showSnackbar(`Login failed: ${responseResult || "Invalid credentials"}`, "red");
        }
      } catch (err) {
        core.showSnackbar(`Login error: ${err.message || "Something went wrong"}`, "red");
      } finally {
        core.setButtonLoading(elements.submitBtn, false);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
