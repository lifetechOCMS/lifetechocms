// MdUserLogin/Assets/js/Register.js
(function () {
  "use strict";

  const core = window.MD_USER_LOGIN;

  if (!core) {
    console.error("MdUserLogin: UserAuthCore.js must be loaded before Register.js");
    return;
  }

  const elements = {
    signUpForm: document.getElementById("signUpForm"),
    passwordInput: document.getElementById("passwordInput"),
    confirmInput: document.getElementById("confirmInput"),
    togglePassword: document.getElementById("togglePassword"),
    toggleConfirm: document.getElementById("toggleConfirm"),
    submitBtn: document.getElementById("submitBtn"),
  };

  elements.togglePassword?.addEventListener("click", () => {
    core.togglePasswordField(elements.passwordInput, elements.togglePassword);
  });
  elements.toggleConfirm?.addEventListener("click", () => {
    core.togglePasswordField(elements.confirmInput, elements.toggleConfirm);
  });

  elements.signUpForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const cfg = core.getConfig();
    const formData = Object.fromEntries(new FormData(elements.signUpForm).entries());
    const confirmPassword = formData.confirm || "";

    if (!formData.username || formData.username.trim().length < 6) {
      core.showSnackbar("Username must be at least 6 characters", "yellow");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email || !emailRegex.test(formData.email.trim())) {
      core.showSnackbar("Please enter a valid email address", "yellow");
      return;
    }
    if (!formData.password || formData.password.length < 6) {
      core.showSnackbar("Password must be at least 6 characters", "yellow");
      return;
    }
    if (formData.password !== confirmPassword) {
      core.showSnackbar("Passwords do not match", "yellow");
      return;
    }

    const finalCsrf = cfg.csrfToken || formData._csrf_token || "";
    formData.github_username = String(formData.github_username || "").trim().replace(/^@+/, "");
    formData.avatar_url = String(formData.avatar_url || "").trim();
    formData.bio = String(formData.bio || "").trim();
    formData._csrf_token = finalCsrf;
    formData.formName = "UserRegForm";

    core.setButtonLoading(elements.submitBtn, true, "Processing...");

    try {
      const data = await core.request("/users", {
        method: "POST",
        csrf: finalCsrf,
        body: formData,
      });
      const { responseCategory, responseResult } = data || {};
      if (String(responseCategory) === "200") {
        core.showSnackbar("Registration Successful", "green");
        setTimeout(() => {
          window.location.href = `${cfg.siteHostAddress}/sign-in`;
        }, 1000);
      } else {
        core.showSnackbar(`Failed: ${responseResult || "Invalid credentials"}`, "red");
      }
    } catch (err) {
      core.showSnackbar(`Error: ${err.message || "Something went wrong"}`, "red");
    } finally {
      core.setButtonLoading(elements.submitBtn, false);
    }
  });
})();
