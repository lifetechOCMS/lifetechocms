(function () {
  const theme = (window.LT_THEME = window.LT_THEME || {});
  theme.modules = theme.modules || {};

  theme.modules.auth = function () {
    const cfg = theme.config || {};
    const setBtnLoading = theme.setButtonLoading || (() => {});
    const TokenManager = theme.api?.TokenManager;
    const baseUrl = cfg.baseUrl || "";
    const csrfToken = cfg.csrfToken || "";
    const siteHost = (cfg.siteHostAddress || "").replace(/\/$/, "");

    if (window.location.pathname.endsWith("/logout")) {
      TokenManager?.clearToken();
    }
    document.querySelectorAll('a[href$="/logout"]').forEach((link) => {
      link.addEventListener("click", () => TokenManager?.clearToken());
    });

    const showAuthAlert = (alertEl, msg, variant = "error") => {
      if (!alertEl) return;
      const styles = {
        success: "bg-emerald-500/10 border-emerald-500/30 text-emerald-300",
        warning: "bg-amber-500/10 border-amber-500/30 text-amber-300",
        error: "bg-rose-500/10 border-rose-500/30 text-rose-300",
      };
      alertEl.textContent = msg;
      alertEl.className = `mb-4 p-3 rounded-xl text-xs font-mono border ${styles[variant] || styles.error}`;
    };

    // Login Handler (POST /users/login)
    const loginForm = document.getElementById("lt-login-form");
    const loginAlert = document.getElementById("lt-login-alert");
    if (loginForm) {
      const emailInput = document.getElementById("login-email");
      const rememberInput = loginForm.querySelector(
        'input[name="rememberMe"], input[name="remember"]',
      );
      const rememberedUser = localStorage.getItem("lifetechRememberedUsername");
      if (rememberedUser && emailInput) {
        emailInput.value = rememberedUser;
        if (rememberInput) rememberInput.checked = true;
      }

      loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const username = emailInput?.value?.trim() || "";
        const password = document.getElementById("login-password")?.value || "";
        const rememberMe = Boolean(rememberInput?.checked);
        const submitBtn = loginForm.querySelector('button[type="submit"]');
        setBtnLoading(submitBtn, true, "Signing in...");

        try {
          const res = await fetch(`${baseUrl}/users/login`, {
            method: "POST",
            credentials: "same-origin",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
              ...(csrfToken ? { "X-CSRF-TOKEN": csrfToken } : {}),
            },
            body: JSON.stringify({
              _csrf_token:
                csrfToken ||
                loginForm.querySelector('input[name="_csrf_token"]')?.value ||
                "",
              username,
              email: username,
              password,
            }),
          });

          const data = await res.json();
          const { responseData, responseCategory, responseResult } = data || {};

          if (String(responseCategory) === "200") {
            showAuthAlert(
              loginAlert,
              "Login successful. Redirecting to Dashboard...",
              "success",
            );

            const tokenName = cfg.tokenName || "";
            if (tokenName && responseData?.[tokenName]) {
              localStorage.setItem(tokenName, responseData[tokenName]);
            }

            if (rememberMe && username) {
              localStorage.setItem("lifetechRememberedUsername", username);
            } else {
              localStorage.removeItem("lifetechRememberedUsername");
            }
            localStorage.removeItem("siteInfo");

            setTimeout(() => {
              window.location.href = `${siteHost}/Dashboard`;
            }, 1000);
          } else {
            showAuthAlert(
              loginAlert,
              `Login failed: ${responseResult || "Invalid credentials"}`,
              "error",
            );
            setBtnLoading(submitBtn, false);
          }
        } catch (err) {
          showAuthAlert(
            loginAlert,
            `Login error: ${err?.message || "Something went wrong"}`,
            "error",
          );
          setBtnLoading(submitBtn, false);
        }
      });
    }

    // Forgot Password CSRF sync
    const forgotForm = document.getElementById("lt-forgot-form");
    forgotForm?.addEventListener("submit", () => {
      const csrfInput = forgotForm.querySelector(
        'input[name="_csrf_token"], input[name="csrf_token"]',
      );
      if (csrfInput && csrfToken && !csrfInput.value) {
        csrfInput.value = csrfToken;
      }
    });

    document.querySelectorAll("[data-toggle-password]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const input = document.getElementById(btn.dataset.togglePassword);
        if (!input) return;
        const isHidden = input.type === "password";
        input.type = isHidden ? "text" : "password";
        btn.innerHTML = isHidden
          ? `<i class="fa-regular fa-eye-slash"></i>`
          : `<i class="fa-regular fa-eye"></i>`;
      });
    });

    // Registration Handler (POST /users)
    const regForm = document.getElementById("lt-register-form");
    const regAlert = document.getElementById("lt-register-alert");
    regForm?.addEventListener("submit", async (e) => {
      e.preventDefault();

      const rawFormData = new FormData(regForm);
      const formData = Object.fromEntries(rawFormData.entries());
      const username = String(formData.username || formData.name || "").trim();
      const email = String(formData.email || "").trim();
      const password = String(formData.password || "");
      const confirmPassword = String(
        formData.confirm || formData.password_confirmation || "",
      );

      if (!username) {
        showAuthAlert(regAlert, "Username is required.", "warning");
        return;
      }
      if (username.length < 6) {
        showAuthAlert(regAlert, "Username must be at least 6 characters.", "warning");
        return;
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email) {
        showAuthAlert(regAlert, "Email address is required.", "warning");
        return;
      }
      if (!emailRegex.test(email)) {
        showAuthAlert(regAlert, "Please enter a valid email address.", "warning");
        return;
      }

      if (!password) {
        showAuthAlert(regAlert, "Password is required.", "warning");
        return;
      }
      if (password.length < 6) {
        showAuthAlert(regAlert, "Password must be at least 6 characters.", "warning");
        return;
      }

      if (!confirmPassword) {
        showAuthAlert(regAlert, "Please confirm your password.", "warning");
        return;
      }
      if (password !== confirmPassword) {
        showAuthAlert(regAlert, "Passwords do not match.", "warning");
        return;
      }

      const avatarUrl = String(formData.avatar_url || "").trim();
      if (avatarUrl && !/^https?:\/\/.+/i.test(avatarUrl)) {
        showAuthAlert(regAlert, "Avatar URL must start with http:// or https://.", "warning");
        return;
      }

      formData._csrf_token = csrfToken || formData._csrf_token || "";
      formData.username = username;
      formData.email = email;
      formData.github_username = String(formData.github_username || "")
        .trim()
        .replace(/^@+/, "");
      formData.avatar_url = avatarUrl;
      formData.bio = String(formData.bio || "").trim();
      formData.formName = "UserRegForm";

      const submitBtn = regForm.querySelector('button[type="submit"]');
      setBtnLoading(submitBtn, true, "Processing...");

      try {
        const res = await fetch(`${baseUrl}/users`, {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            ...(csrfToken ? { "X-CSRF-TOKEN": csrfToken } : {}),
          },
          body: JSON.stringify(formData),
        });

        const data = await res.json();
        const { responseCategory, responseResult } = data || {};

        if (String(responseCategory) === "200") {
          showAuthAlert(regAlert, "Registration Successful.", "success");
          setTimeout(() => {
            window.location.href = `${siteHost}/sign-in`;
          }, 1000);
        } else {
          showAuthAlert(
            regAlert,
            `Failed: ${responseResult || "Invalid credentials"}`,
            "error",
          );
        }
      } catch (err) {
        showAuthAlert(
          regAlert,
          `Error: ${err?.message || "Something went wrong"}`,
          "error",
        );
      } finally {
        setBtnLoading(submitBtn, false);
      }
    });

    // Extracted Login.html view handler (#loginForm)
    const viewLoginForm = document.getElementById("loginForm");
    if (viewLoginForm) {
      const usernameEl = document.getElementById("username");
      const passwordEl = document.getElementById("password");
      const rememberEl = document.getElementById("rememberMe");
      const toggleBtn = document.getElementById("togglePassword");
      const submitBtn = document.getElementById("submitBtn");
      const snackbarEl = document.getElementById("snackbar");
      let showPassword = false;

      const showSnackbar = (message, color = "green") => {
        if (!snackbarEl) return;
        const bg = color === "green" ? "bg-emerald-600" : "bg-rose-600";
        snackbarEl.textContent = message;
        snackbarEl.className = `fixed top-6 left-1/2 -translate-x-1/2 z-[80] px-5 py-3 rounded-xl shadow-2xl text-white text-xs font-mono transition-all duration-300 flex items-center gap-2 ${bg}`;
        const icon = document.createElement("i");
        icon.className = `fa-solid ${color === "green" ? "fa-circle-check" : "fa-circle-exclamation"}`;
        snackbarEl.prepend(icon);
        setTimeout(() => snackbarEl.classList.add("hidden"), color === "green" ? 2000 : 3200);
      };

      const rememberedUsername = localStorage.getItem("lifetechRememberedUsername");
      if (rememberedUsername && usernameEl) {
        usernameEl.value = rememberedUsername;
        if (rememberEl) rememberEl.checked = true;
      }

      toggleBtn?.addEventListener("click", () => {
        showPassword = !showPassword;
        if (passwordEl) passwordEl.type = showPassword ? "text" : "password";
        const icon = toggleBtn.querySelector("i");
        if (icon) {
          icon.classList.toggle("fa-eye", !showPassword);
          icon.classList.toggle("fa-eye-slash", showPassword);
        }
      });

      viewLoginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const username = usernameEl?.value.trim() || "";
        const password = passwordEl?.value || "";
        const rememberMe = Boolean(rememberEl?.checked);
        const csrfInput = viewLoginForm.querySelector('input[name="_csrf_token"]');
        const finalCsrf = csrfToken || csrfInput?.value || "";

        setBtnLoading(submitBtn, true, "Logging in...");

        try {
          const res = await fetch(`${baseUrl}/users/login`, {
            method: "POST",
            credentials: "same-origin",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
              ...(finalCsrf ? { "X-CSRF-TOKEN": finalCsrf } : {}),
            },
            body: JSON.stringify({ _csrf_token: finalCsrf, username, password }),
          });
          const data = await res.json();
          const { responseData, responseCategory, responseResult } = data || {};

          if (String(responseCategory) === "200") {
            showSnackbar("Login Successfully", "green");
            const tokenName = cfg.tokenName || "";
            if (tokenName && responseData?.[tokenName]) {
              localStorage.setItem(tokenName, responseData[tokenName]);
            }
            if (rememberMe && username) {
              localStorage.setItem("lifetechRememberedUsername", username);
            } else {
              localStorage.removeItem("lifetechRememberedUsername");
            }
            localStorage.removeItem("siteInfo");
            setTimeout(() => {
              window.location.href = `${siteHost}/user-dashboard`;
            }, 1000);
          } else {
            showSnackbar(`Login failed: ${responseResult || "Invalid credentials"}`, "red");
          }
        } catch (err) {
          showSnackbar(`Login error: ${err.message || "Something went wrong"}`, "red");
        } finally {
          setBtnLoading(submitBtn, false);
        }
      });
    }

    // Extracted Register.html view handler (#signUpForm)
    const signUpForm = document.getElementById("signUpForm");
    if (signUpForm) {
      const passwordInput = document.getElementById("passwordInput");
      const confirmInput = document.getElementById("confirmInput");
      const togglePassword = document.getElementById("togglePassword");
      const toggleConfirm = document.getElementById("toggleConfirm");
      const submitBtn = document.getElementById("submitBtn");
      const snackbarEl = document.getElementById("snackbar");

      const showSnackbar = (message, color = "green") => {
        if (!snackbarEl) return;
        const bg = color === "green" ? "bg-emerald-600" : color === "yellow" ? "bg-amber-600" : "bg-rose-600";
        snackbarEl.textContent = message;
        snackbarEl.className = `fixed top-6 left-1/2 -translate-x-1/2 z-[80] px-5 py-3 rounded-xl shadow-2xl text-white text-xs font-mono transition-all duration-300 flex items-center gap-2 ${bg}`;
        const icon = document.createElement("i");
        icon.className = `fa-solid ${color === "green" ? "fa-circle-check" : "fa-circle-exclamation"}`;
        snackbarEl.prepend(icon);
        setTimeout(() => snackbarEl.classList.add("hidden"), color === "green" ? 2000 : 3200);
      };

      const bindToggle = (btn, input) => {
        btn?.addEventListener("click", () => {
          if (!input) return;
          const show = input.type === "password";
          input.type = show ? "text" : "password";
          const icon = btn.querySelector("i");
          if (icon) {
            icon.classList.toggle("fa-eye", !show);
            icon.classList.toggle("fa-eye-slash", show);
          }
        });
      };
      bindToggle(togglePassword, passwordInput);
      bindToggle(toggleConfirm, confirmInput);

      signUpForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const formData = Object.fromEntries(new FormData(signUpForm).entries());
        const confirmPassword = formData.confirm || "";

        if (!formData.username || formData.username.trim().length < 6) {
          showSnackbar("Username must be at least 6 characters", "yellow");
          return;
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!formData.email || !emailRegex.test(formData.email.trim())) {
          showSnackbar("Please enter a valid email address", "yellow");
          return;
        }
        if (!formData.password || formData.password.length < 6) {
          showSnackbar("Password must be at least 6 characters", "yellow");
          return;
        }
        if (formData.password !== confirmPassword) {
          showSnackbar("Passwords do not match", "yellow");
          return;
        }

        const finalCsrf = csrfToken || formData._csrf_token || "";
        formData._csrf_token = finalCsrf;
        formData.formName = "UserRegForm";

        setBtnLoading(submitBtn, true, "Processing...");

        try {
          const res = await fetch(`${baseUrl}/users`, {
            method: "POST",
            credentials: "same-origin",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
              ...(finalCsrf ? { "X-CSRF-TOKEN": finalCsrf } : {}),
            },
            body: JSON.stringify(formData),
          });
          const data = await res.json();
          const { responseCategory, responseResult } = data || {};
          if (String(responseCategory) === "200") {
            showSnackbar("Registration Successful", "green");
            setTimeout(() => {
              window.location.href = `${siteHost}/sign-in`;
            }, 1000);
          } else {
            showSnackbar(`Failed: ${responseResult || "Invalid credentials"}`, "red");
          }
        } catch (err) {
          showSnackbar(`Error: ${err.message || "Something went wrong"}`, "red");
        } finally {
          setBtnLoading(submitBtn, false);
        }
      });
    }
  };
})();
