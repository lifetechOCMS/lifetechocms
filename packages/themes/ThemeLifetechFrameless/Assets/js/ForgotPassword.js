(function () {
  "use strict";

  const theme = (window.LT_THEME = window.LT_THEME || {});
  theme.modules = theme.modules || {};

  theme.modules.forgotPassword = function () {
    const forgotForm = document.getElementById("forgotPasswordForm");
    if (!forgotForm) return;

    const cfg = theme.config || {};
    const setBtnLoading = theme.setButtonLoading || (() => {});
    const baseUrl = cfg.baseUrl || "";
    const siteHost = (cfg.siteHostAddress || "").replace(/\/$/, "");
    const csrfToken = cfg.csrfToken || "";

    const elements = {
      forgotForm,
      emailInput: document.getElementById("recoveryEmail"),
      snackbar: document.getElementById("snackbar"),
      submitBtn: forgotForm.querySelector('button[type="submit"]'),
      formContainer: forgotForm.parentElement,
    };

    function showSnackbar(message, color = "green") {
      if (!elements.snackbar) return;
      elements.snackbar.textContent = message;
      elements.snackbar.className = `fixed top-20 left-1/2 -translate-x-1/2 z-[90] px-5 py-3 rounded-xl shadow-2xl text-white text-xs font-mono transition-all duration-300 flex items-center ${color === "green" ? "bg-emerald-600" : "bg-rose-600"}`;

      const icon = document.createElement("i");
      icon.className = `fas ${color === "green" ? "fa-check-circle" : "fa-exclamation-circle"} mr-2`;
      elements.snackbar.prepend(icon);

      elements.snackbar.classList.remove("hidden");
      const hideTime = color === "green" ? 2000 : 3000;
      setTimeout(() => {
        elements.snackbar.classList.add("fade-out");
        setTimeout(() => {
          elements.snackbar.classList.add("hidden");
          elements.snackbar.classList.remove("fade-out");
        }, 300);
      }, hideTime);
    }

    function toggleLoading(isLoading) {
      const btn =
        document.querySelector('#forgotPasswordForm button[type="submit"]') ||
        elements.submitBtn;
      setBtnLoading(btn, isLoading, "Processing...");
    }

    async function requestPassword(email) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);

      try {
        const response = await fetch(`${baseUrl}/users/request-password-reset`, {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            ...(csrfToken ? { "X-CSRF-TOKEN": csrfToken } : {}),
          },
          body: JSON.stringify({ email, _csrf_token: csrfToken }),
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        return response.json();
      } finally {
        clearTimeout(timeoutId);
      }
    }

    async function handleForgotSubmit(e) {
      e.preventDefault();
      const emailInput = document.getElementById("recoveryEmail");
      const email = emailInput?.value.trim() || "";
      if (!email) return;

      toggleLoading(true);

      try {
        const data = await requestPassword(email);
        showSnackbar(`${data.responseResult}`, "green");
        if (emailInput) emailInput.value = "";
        renderOTPVerifyPage(email);
      } catch (error) {
        console.error("Reset Request Error:", error);
        showSnackbar("Network error. Please try again later.", "red");
        toggleLoading(false);
      }
    }

    function resetResendButton(buttonElement) {
      buttonElement.disabled = false;
      buttonElement.innerHTML = "Resend Token";
      buttonElement.classList.remove("text-gray-400", "cursor-not-allowed");
      buttonElement.classList.add("hover:text-emerald-600", "text-gray-500");
    }

    function startResendCooldown(duration, resendBtn) {
      let timer = duration;
      const resendInterval = setInterval(() => {
        const minutes = String(Math.floor(timer / 60)).padStart(2, "0");
        const seconds = String(timer % 60).padStart(2, "0");
        resendBtn.innerHTML = `Wait for <span class="text-xl">${minutes}m : ${seconds}s</span> to resend token`;
        timer--;

        if (timer < 0) {
          clearInterval(resendInterval);
          resetResendButton(resendBtn);
        }
      }, 1000);
    }

    async function resendToken(email, el) {
      const buttonElement = el.currentTarget || el.target.closest("button");
      const resendBtn = buttonElement?.querySelector("#resendText");
      if (!resendBtn) return;

      if (!email) {
        showSnackbar("Something went wrong. Reload and try again.", "red");
        return;
      }
      if (resendBtn.disabled) return;

      resendBtn.disabled = true;
      resendBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-[1px]"></i> Sending...';
      resendBtn.classList.remove("hover:text-emerald-600", "text-gray-500");
      resendBtn.classList.add("text-gray-400", "cursor-not-allowed");

      try {
        const data = await requestPassword(email);
        if (String(data?.responseCategory) === "200") {
          showSnackbar("New code sent to your email!", "green");
          startResendCooldown(120, resendBtn);
        } else {
          showSnackbar(data?.responseResult || "Failed to resend code", "red");
          resetResendButton(resendBtn);
        }
      } catch (error) {
        console.error("Resend OTP error:", error);
        showSnackbar("Network error while resending", "red");
        resetResendButton(resendBtn);
      }
    }

    function renderOTPVerifyPage(targetEmail) {
      elements.formContainer.innerHTML = `
        <div class="animate-fade-in flex flex-col h-full justify-center">
          <div class="text-center mb-7">
            <h3 class="lt-fp-heading font-display font-bold text-2xl sm:text-3xl">Verify Identity</h3>
            <div class="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
              <p>If an account is associated with:</p>
              <p class="font-mono font-semibold text-cyan-600 dark:text-cyan-400 break-all my-1">${targetEmail}</p>
              <p>You will receive a 6-digit code. Please enter it below to complete the process.</p>
            </div>
            <div class="mt-4 inline-flex items-center text-xs font-mono bg-cyan-500/10 border border-cyan-500/25 px-3 py-1.5 rounded-full text-cyan-700 dark:text-cyan-300 font-medium">
              <i class="fas fa-clock mr-1.5"></i> Expires in 10 minutes
            </div>
          </div>

          <form id="otpVerifyForm" class="space-y-7">
            <div class="text-center">
              <label class="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-4">Enter OTP</label>
              <div class="flex justify-between gap-2 max-w-xs mx-auto" id="otp-inputs">
                ${Array(6)
                  .fill(0)
                  .map(
                    () =>
                      '<input type="text" pattern="\\d*" inputmode="numeric" maxlength="1" class="otp-field lt-fp-input w-10 h-14 lg:w-12 lg:h-16 text-center text-2xl font-bold border-2 rounded-xl outline-none transition-all">',
                  )
                  .join("")}
              </div>
            </div>
            <button type="submit" class="lt-fp-btn w-full font-semibold text-sm py-3.5 rounded-xl shadow-lg shadow-cyan-500/20 transition-all active:scale-[0.98] cursor-pointer">
              Verify Code
            </button>
          </form>

          <div class="mt-8 text-center space-y-3">
            <p class="text-xs text-slate-500 dark:text-slate-400">Didn't receive the email? Check your spam folder.</p>
            <div class="flex flex-col gap-2">
              <button type="button" id="resendBtn" class="text-xs font-mono text-slate-600 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors cursor-pointer">
                Didn't receive code? <span class="font-bold text-cyan-600 dark:text-cyan-400" id="resendText">Resend Token</span>
              </button>
              <button type="button" id="forgotPasswordPage" class="text-cyan-600 dark:text-cyan-400 font-semibold hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors text-xs font-mono cursor-pointer">
                <i class="fas fa-arrow-left mr-2"></i> Try a different email
              </button>
            </div>
          </div>
        </div>
      `;

      initOTP(targetEmail);
      document
        .getElementById("resendBtn")
        ?.addEventListener("click", (e) => resendToken(targetEmail, e));
    }

    function initOTP(email) {
      const inputs = document.querySelectorAll(".otp-field");
      const form = document.getElementById("otpVerifyForm");
      const submitBtn = form?.querySelector('button[type="submit"]');
      let submitTimeout = null;

      if (!form || !submitBtn) return;

      form.onsubmit = async (e) => {
        e.preventDefault();
        const otpCode = Array.from(inputs)
          .map((i) => i.value)
          .join("");
        if (otpCode.length < 6) return;

        setBtnLoading(submitBtn, true, "Verifying...");
        let isSuccess = false;

        try {
          const res = await fetch(`${baseUrl}/users/verify-otp`, {
            method: "POST",
            credentials: "same-origin",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
              ...(csrfToken ? { "X-CSRF-TOKEN": csrfToken } : {}),
            },
            body: JSON.stringify({ email, otp: otpCode, _csrf_token: csrfToken }),
          });

          const data = await res.json();
          if (String(data.responseCategory) === "200" && data?.responseData?.validationToken) {
            isSuccess = true;
            showSnackbar("Verified successfully", "green");
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Redirecting...';
            setTimeout(() => {
              renderNewPasswordPage(email, data.responseData.validationToken);
            }, 1000);
          } else {
            showSnackbar(data.responseResult || "Invalid or expired code", "red");
            inputs.forEach((i) => (i.value = ""));
            inputs[0]?.focus();
          }
        } catch (err) {
          console.error(err);
          showSnackbar("Network error. Try again.", "red");
        } finally {
          if (!isSuccess) {
            setBtnLoading(submitBtn, false);
          }
        }
      };

      inputs.forEach((input, index) => {
        input.addEventListener("input", () => {
          input.value = input.value.replace(/[^0-9]/g, "").slice(0, 1);
        });

        input.addEventListener("keyup", (e) => {
          if (/^[0-9]$/.test(e.key) && index < inputs.length - 1) {
            inputs[index + 1].focus();
          }
          if (e.key === "Backspace" && input.value === "" && index > 0) {
            inputs[index - 1].focus();
          }
          const fullCode = Array.from(inputs)
            .map((i) => i.value)
            .join("");
          if (fullCode.length === 6) {
            clearTimeout(submitTimeout);
            submitTimeout = setTimeout(() => form.requestSubmit(), 150);
          }
        });

        input.addEventListener("paste", (e) => {
          const data = e.clipboardData.getData("text").trim();
          if (/^\d{6}$/.test(data)) {
            const digits = data.split("");
            inputs.forEach((inp, i) => (inp.value = digits[i]));
            inputs[inputs.length - 1]?.focus();
          }
          e.preventDefault();
        });
      });

      if (inputs.length) inputs[0].focus();
    }

    function renderNewPasswordPage(email, validationToken) {
      elements.formContainer.innerHTML = `
        <div class="animate-fade-in flex flex-col h-full justify-center">
          <div class="text-center mb-7">
            <h3 class="lt-fp-heading font-display font-bold text-2xl sm:text-3xl">New Password</h3>
            <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-2">
              Verified for <span class="font-mono text-cyan-600 dark:text-cyan-400 font-semibold">${email}</span>.<br>
              Please enter your new secure password.
            </p>
          </div>

          <form id="finalResetForm" class="space-y-5">
            <div>
              <label class="block text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5">New Password</label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-slate-500 text-xs">
                  <i class="fas fa-lock"></i>
                </div>
                <input type="password" id="resetPassword" required
                  class="lt-fp-input w-full border pl-10 pr-11 py-3 rounded-xl text-sm placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none transition"
                  placeholder="At least 8 characters">
                <button type="button" id="toggleResetPassword" aria-label="Toggle password visibility"
                  class="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-cyan-500 transition cursor-pointer">
                  <i class="fa-solid fa-eye text-xs"></i>
                </button>
              </div>
            </div>

            <div>
              <label class="block text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5">Confirm Password</label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-slate-500 text-xs">
                  <i class="fas fa-shield-alt"></i>
                </div>
                <input type="password" id="confirmResetPassword" required
                  class="lt-fp-input w-full border pl-10 pr-11 py-3 rounded-xl text-sm placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none transition"
                  placeholder="Repeat password">
                <button type="button" id="toggleConfirmResetPassword" aria-label="Toggle confirm password visibility"
                  class="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-cyan-500 transition cursor-pointer">
                  <i class="fa-solid fa-eye text-xs"></i>
                </button>
              </div>
            </div>

            <button type="submit" id="finalResetBtn" class="lt-fp-btn w-full font-semibold text-sm py-3.5 rounded-xl shadow-lg shadow-cyan-500/20 transition-all active:scale-[0.98] flex items-center justify-center cursor-pointer">
              Update Password
            </button>
          </form>
        </div>
      `;

      const bindEyeToggle = (btnId, inputId) => {
        const btn = document.getElementById(btnId);
        const inp = document.getElementById(inputId);
        btn?.addEventListener("click", () => {
          if (!inp) return;
          const isPwd = inp.type === "password";
          inp.type = isPwd ? "text" : "password";
          btn.innerHTML = isPwd
            ? '<i class="fa-solid fa-eye-slash text-xs"></i>'
            : '<i class="fa-solid fa-eye text-xs"></i>';
        });
      };
      bindEyeToggle("toggleResetPassword", "resetPassword");
      bindEyeToggle("toggleConfirmResetPassword", "confirmResetPassword");
      handleFinalPasswordSubmit(email, validationToken);
    }

    function renderForgotPasswordPage() {
      elements.formContainer.innerHTML = `
        <div class="animate-fade-in">
          <div class="mb-7">
            <h3 class="lt-fp-heading font-display font-bold text-2xl sm:text-3xl">Forgot Password?</h3>
            <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5">Enter the email address associated with your account.</p>
          </div>

          <form id="forgotPasswordForm" class="space-y-5">
            <div>
              <label for="recoveryEmail" class="block text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5">Email Address</label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-slate-500 text-xs">
                  <i class="fa-solid fa-envelope"></i>
                </div>
                <input
                  type="email"
                  id="recoveryEmail"
                  name="email"
                  required
                  class="lt-fp-input w-full border pl-10 pr-4 py-3 rounded-xl text-sm placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none transition"
                  placeholder="dev@lifetech.host"
                >
              </div>
            </div>

            <button type="submit" class="lt-fp-btn w-full font-semibold text-sm py-3.5 rounded-xl shadow-lg shadow-cyan-500/20 transition-all flex items-center justify-center cursor-pointer">
              Send Reset Link
            </button>
          </form>

          <div class="mt-7 pt-5 border-t border-slate-200 dark:border-white/10 text-center">
            <button type="button" id="backToLogin" class="text-slate-600 dark:text-slate-300 hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors text-xs font-mono inline-flex items-center gap-2 cursor-pointer">
              <i class="fa-solid fa-arrow-left"></i> Back to Login
            </button>
          </div>
        </div>
      `;

      document
        .getElementById("forgotPasswordForm")
        ?.addEventListener("submit", handleForgotSubmit);
      document
        .getElementById("backToLogin")
        ?.addEventListener("click", () => {
          window.location.href = `${siteHost}/sign-in`;
        });
    }

    function handleFinalPasswordSubmit(email, token) {
      const form = document.getElementById("finalResetForm");
      form?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const password = document.getElementById("resetPassword")?.value || "";
        const confirm = document.getElementById("confirmResetPassword")?.value || "";

        if (password !== confirm) {
          showSnackbar("Passwords do not match", "red");
          return;
        }

        const btn = document.getElementById("finalResetBtn");
        setBtnLoading(btn, true, "Saving...");

        try {
          const res = await fetch(`${baseUrl}/users/reset-password`, {
            method: "POST",
            credentials: "same-origin",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
              ...(csrfToken ? { "X-CSRF-TOKEN": csrfToken } : {}),
            },
            body: JSON.stringify({ email, token, password, _csrf_token: csrfToken }),
          });

          const data = await res.json();
          if (String(data.responseCategory) === "200") {
            showSnackbar("Password updated! Redirecting...", "green");
            setTimeout(() => {
              window.location.href = `${siteHost}/sign-in`;
            }, 2000);
          } else {
            showSnackbar(data.responseResult || "Reset failed", "red");
          }
        } catch {
          showSnackbar("Network error", "red");
        } finally {
          setBtnLoading(btn, false);
        }
      });
    }

    document.addEventListener("click", (e) => {
      const btn = e.target.closest("#forgotPasswordPage");
      if (!btn) return;
      e.preventDefault();
      renderForgotPasswordPage();
    });

    forgotForm.addEventListener("submit", handleForgotSubmit);
  };
})();
