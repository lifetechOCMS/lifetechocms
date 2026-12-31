// MdUserLogin/Assets/js/ChangePassword.js
(function () {
  "use strict";

  const core = window.MD_USER_LOGIN;
  if (!core) {
    console.error("MdUserLogin: UserAuthCore.js must be loaded before ChangePassword.js");
    return;
  }

  document.addEventListener("DOMContentLoaded", () => {
    const root = document.getElementById("md-change-password");
    const userDetailsKey = root?.dataset.userDetailsKey || "userDetails";

    let localUser = null;
    try {
      localUser = JSON.parse(localStorage.getItem(userDetailsKey));
    } catch (_) {
      localUser = null;
    }

    const userId = localUser?.ltId || "";
    const form = document.getElementById("changePasswordForm");
    const newPassInput = document.getElementById("security-new-pass");
    const confirmPassInput = document.getElementById("security-confirm-pass");
    const confirmIcon = document.getElementById("confirm_password_icon");

    function checkPasswordMatch() {
      if (!confirmIcon || !newPassInput || !confirmPassInput) return;

      const newPass = newPassInput.value;
      const confirmPass = confirmPassInput.value;

      if (confirmPass.length > 0 && newPass === confirmPass) {
        confirmIcon.classList.remove("text-gray-400");
        confirmIcon.classList.add("text-green-600");
      } else {
        confirmIcon.classList.remove("text-green-600");
        confirmIcon.classList.add("text-gray-400");
      }
    }

    if (newPassInput && confirmPassInput) {
      newPassInput.addEventListener("input", checkPasswordMatch);
      confirmPassInput.addEventListener("input", checkPasswordMatch);
    }

    if (!form) return;

    function notify(title, text, icon) {
      if (typeof Swal !== "undefined") {
        Swal.fire(title, text, icon);
      } else {
        const color = icon === "success" ? "green" : icon === "warning" ? "yellow" : "red";
        core.showSnackbar(text, color);
      }
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const currentPass = document.getElementById("security-current-pass").value.trim();
      const newPass = newPassInput.value;
      const confirmPass = confirmPassInput.value;
      const submitBtn = form.querySelector('button[type="submit"]');

      if (!userId) {
        notify("Notice", "You must be signed in to change your password.", "warning");
        return;
      }
      if (!currentPass) {
        notify("Notice", "Please provide your current password.", "warning");
        return;
      }
      if (newPass.length < 8) {
        notify("Notice", "New password must be at least 8 characters long.", "warning");
        return;
      }
      if (newPass !== confirmPass) {
        notify("Notice", "New passwords do not match.", "warning");
        return;
      }
      if (currentPass === newPass) {
        notify("Notice", "New password must be different from your current password.", "warning");
        return;
      }

      core.setButtonLoading(submitBtn, true, "Updating...");

      try {
        const result = await core.request(`/users/${userId}/change-password`, {
          method: "PATCH",
          auth: true,
          body: {
            currentPassword: currentPass,
            password: newPass,
            confirm: confirmPass,
          },
        });
        const { responseCategory, responseResult, message } = result || {};

        if (responseCategory == 200) {
          notify("Success", "Password updated successfully!", "success");
          form.reset();

          form.querySelectorAll('input[type="text"]').forEach((inp) => {
            inp.type = "password";
          });
          form.querySelectorAll('button[type="button"] i').forEach((icon) => {
            icon.className = "far fa-eye text-sm";
          });

          if (confirmIcon) {
            confirmIcon.classList.remove("text-emerald-600", "text-green-600");
            confirmIcon.classList.add("text-gray-400");
          }
        } else {
          notify("Error", responseResult || message || "Unable to update password. Verify your current password.", "error");
        }
      } catch (error) {
        console.error("Password Update Error:", error);
        notify("Error", "Network error. Please try again later.", "error");
      } finally {
        core.setButtonLoading(submitBtn, false);
      }
    });
  });
})();
