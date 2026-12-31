// MdUserLogin/Assets/js/ForgotPassword.js
(function() {
    'use strict';

    const core = window.MD_USER_LOGIN;
    if (!core) {
        console.error("MdUserLogin: UserAuthCore.js must be loaded before ForgotPassword.js");
        return;
    }

    let resendInterval = null;

    const cfg = core.getConfig();
    const signInUrl = document.getElementById("md-forgot-password")?.dataset.signinUrl || `${cfg.siteHostAddress}/sign-in`;

    const elements = {
        forgotForm: document.getElementById('forgotPasswordForm'),
        emailInput: document.getElementById('recoveryEmail'),
        snackbar: document.getElementById('snackbar'),
        submitBtn: document.getElementById('forgotPasswordForm')?.querySelector('button[type="submit"]'),
        formContainer: document.querySelector('#forgotPasswordForm')?.parentElement // The right-side div
    };
    
    const showSnackbar = (message, color = 'green') => core.showSnackbar(message, color);
    
    // handle form submit
    async function handleForgotSubmit(e) {
        e.preventDefault();
        
        const emailInput = document.getElementById('recoveryEmail');
        const email = emailInput.value.trim();
        if (!email) return;

        // 1. Enter Loading State
        toggleLoading(true);

        try {
            const data = await requestPassword(email);
            showSnackbar(`${data.responseResult}`, 'green');
            // 3. Transition UI regardless
            emailInput.value = "";
            renderOTPVerifyPage(email);

        } catch (error) {
            console.error('Reset Request Error:', error);
            showSnackbar('Network error. Please try again later.', 'red');
            toggleLoading(false);
        }
    }
    

    function toggleLoading(isLoading) {
        const btn = document.querySelector('#forgotPasswordForm button[type="submit"]') || elements.submitBtn;
        core.setButtonLoading(btn, isLoading, 'Processing...');
    }

    function renderOTPVerifyPage(targetEmail) {
        const safeEmail = core.escapeHtml(targetEmail);
        elements.formContainer.innerHTML = `
            <div class="animate-fade-in flex flex-col h-full justify-center px-2 lg:px-4">
                
                <div class="text-center mb-7">
                    <h3 class="font-display text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">Verify Identity</h3>
                    
                    <div class="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
                        <p>If an account is associated with:</p>
                        <p class="font-semibold text-cyan-600 dark:text-cyan-300 break-all my-1">${safeEmail}</p>
                        <p>You will receive a 6-digit code. Please enter it below to complete the process.</p>
                    </div>
                
                    <div class="mt-5 inline-flex items-center text-xs font-mono bg-cyan-500/10 border border-cyan-500/25 px-3 py-1.5 rounded-full text-cyan-700 dark:text-cyan-300 font-medium">
                        <i class="fas fa-clock mr-1.5"></i> Expires in 10 minutes
                    </div>
                </div>
    
                <form id="otpVerifyForm" class="space-y-8">
                    <div class="text-center">
                        <label class="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-5">Enter OTP</label>
                        
                        <div class="flex justify-between gap-2 max-w-xs mx-auto" id="otp-inputs">
                            ${Array(6).fill(0).map(() => `
                                <input type="text" pattern="\\d*" inputmode="numeric" maxlength="1" 
                                class="otp-field w-10 h-14 lg:w-12 lg:h-16 text-center text-2xl font-bold bg-slate-50 dark:bg-[#070B14] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white rounded-xl focus:border-cyan-500 dark:focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 outline-none transition-all">
                            `).join('')}
                        </div>
                    </div>
    
                    <button type="submit" class="w-full bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-400 dark:hover:bg-cyan-300 text-white dark:text-[#070B14] font-semibold text-sm py-3.5 rounded-xl shadow-lg shadow-cyan-500/20 transition-all active:scale-[0.98]">
                        Verify Code
                    </button>
                </form>
    
                <div class="mt-8 text-center space-y-3">
                    <p class="text-xs text-slate-500 dark:text-slate-400">Didn't receive the email? Check your spam folder.</p>
                    
                    <div class="flex flex-col gap-2">
                        <button type="button" id="resendBtn" class="text-xs font-mono text-slate-600 dark:text-slate-300 hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors">
                            Didn't receive code? <span class="font-bold text-cyan-600 dark:text-cyan-300" id="resendText">Resend Token</span>
                        </button>
    
                        <button id="forgotPasswordPage" class="text-cyan-600 dark:text-cyan-300 font-semibold hover:underline transition-colors text-xs font-mono">
                            <i class="fas fa-arrow-left mr-1.5"></i> Try a different email
                        </button>
                    </div>
                </div>
            </div>
        `;
    
        // Re-initialize logic
        initOTP(targetEmail);
        document.getElementById('resendBtn').addEventListener('click', (e) => resendToken(targetEmail, e));
        // resendToken();
    }

    function initOTP(email) {
        const inputs = document.querySelectorAll('.otp-field');
        const form = document.getElementById('otpVerifyForm');
        const submitBtn = form.querySelector('button[type="submit"]');
    
        let submitTimeout = null;
    
        // ---- SUBMIT HANDLER (no duplication) ----
        form.onsubmit = async (e) => {
            e.preventDefault();
    
            const otpCode = Array.from(inputs).map(i => i.value).join('');
            if (otpCode.length < 6) return;
    
            core.setButtonLoading(submitBtn, true, 'Verifying...');
    
            let isSuccess = false;
    
            try {
                const data = await core.request('/users/verify-otp', {
                    method: 'POST',
                    useCsrf: true,
                    body: { email, otp: otpCode }
                });
    
                if (data.responseCategory === "200" && data?.responseData?.validationToken) {
                    isSuccess = true;
    
                    showSnackbar('Verified successfully', 'green');
    
                    core.setButtonLoading(submitBtn, true, 'Redirecting...');
    
                    setTimeout(() => {
                        renderNewPasswordPage(email, data.responseData.validationToken);
                    }, 1000);
    
                } else {
                    showSnackbar(data.responseResult || 'Invalid or expired code', 'red');
                    inputs.forEach(i => i.value = '');
                    inputs[0].focus();
                }
    
            } catch (err) {
                console.error(err);
                showSnackbar('Network error. Try again.', 'red');
            } finally {
                if (!isSuccess) {
                    core.setButtonLoading(submitBtn, false);
                }
            }
        };
    
        // ---- INPUT BEHAVIOR ----
        inputs.forEach((input, index) => {
    
            // Strict numeric enforcement
            input.addEventListener('input', () => {
                input.value = input.value.replace(/[^0-9]/g, '').slice(0, 1);
            });
    
            input.addEventListener('keyup', (e) => {
    
                if (/^[0-9]$/.test(e.key)) {
                    if (index < inputs.length - 1) {
                        inputs[index + 1].focus();
                    }
                }
    
                if (e.key === 'Backspace') {
                    if (input.value === '' && index > 0) {
                        inputs[index - 1].focus();
                    }
                }
    
                const fullCode = Array.from(inputs).map(i => i.value).join('');
    
                if (fullCode.length === 6) {
                    clearTimeout(submitTimeout);
                    submitTimeout = setTimeout(() => form.requestSubmit(), 150);
                }
            });
    
            input.addEventListener('paste', (e) => {
                const data = e.clipboardData.getData('text').trim();
    
                if (/^\d{6}$/.test(data)) {
                    const digits = data.split('');
                    inputs.forEach((inp, i) => inp.value = digits[i]);
    
                    inputs[inputs.length - 1].focus();

                    // clearTimeout(submitTimeout);
                    // submitTimeout = setTimeout(() => form.requestSubmit(), 150);
                }
    
                e.preventDefault();
            });
        });
    
        // Autofocus first input
        if (inputs.length) inputs[0].focus();
    }
    
    function renderNewPasswordPage(email, validationToken) {
        const safeEmail = core.escapeHtml(email);
        elements.formContainer.innerHTML = `
            <div class="animate-fade-in flex flex-col h-full justify-center px-2 lg:px-4">
                
                <div class="text-center mb-7">
                    <h3 class="font-display text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">New Password</h3>
                    <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-2">
                        Verified for <span class="text-cyan-600 dark:text-cyan-300 font-semibold">${safeEmail}</span>.<br>
                        Please enter your new secure password.
                    </p>
                </div>
    
                <form id="finalResetForm" class="space-y-4">
                    <div>
                        <label class="block text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5">New Password</label>
                        <div class="relative">
                            <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-slate-500 text-xs">
                                <i class="fas fa-lock"></i>
                            </div>
                            <input type="password" id="resetPassword" required 
                                class="w-full bg-slate-50 dark:bg-[#070B14] border border-slate-300 dark:border-white/10 pl-10 pr-4 py-3 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-cyan-500 dark:focus:border-cyan-400 transition-all"
                                placeholder="At least 8 characters">
                        </div>
                    </div>
    
                    <div>
                        <label class="block text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5">Confirm Password</label>
                        <div class="relative">
                            <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-slate-500 text-xs">
                                <i class="fas fa-shield-alt"></i>
                            </div>
                            <input type="password" id="confirmResetPassword" required 
                                class="w-full bg-slate-50 dark:bg-[#070B14] border border-slate-300 dark:border-white/10 pl-10 pr-4 py-3 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-cyan-500 dark:focus:border-cyan-400 transition-all"
                                placeholder="Repeat password">
                        </div>
                    </div>
    
                    <button type="submit" id="finalResetBtn" class="w-full bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-400 dark:hover:bg-cyan-300 text-white dark:text-[#070B14] font-semibold text-sm py-3.5 rounded-xl shadow-lg shadow-cyan-500/20 transition-all active:scale-[0.98] flex items-center justify-center">
                        Update Password
                    </button>
                </form>
            </div>
        `;
    
        // Attach Final Logic
        handleFinalPasswordSubmit(email, validationToken);
    }
    // Forgot Password return Page
    function renderForgotPasswordPage() {
        elements.formContainer.innerHTML = `
            <div class="animate-fade-in">
                <div class="mb-7">
                    <h3 class="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white mb-1.5">Forgot Password?</h3>
                    <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400">Enter the email address associated with your account.</p>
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
                                class="w-full bg-slate-50 dark:bg-[#070B14] border border-slate-300 dark:border-white/10 pl-10 pr-4 py-3 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-cyan-500 dark:focus:border-cyan-400 transition"
                                placeholder="dev@lifetech.host"
                            >
                        </div>
                    </div>
    
                    <button 
                        type="submit" 
                        class="w-full bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-400 dark:hover:bg-cyan-300 text-white dark:text-[#070B14] font-semibold text-sm py-3.5 rounded-xl shadow-lg shadow-cyan-500/20 transition-all flex items-center justify-center"
                    >
                        Send Reset Link
                    </button>
                </form>
    
                <div class="mt-7 pt-5 border-t border-slate-200 dark:border-white/10 text-center">
                    <button id="backToLogin" class="text-slate-600 dark:text-slate-300 hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors text-xs font-mono inline-flex items-center gap-2">
                        <i class="fa-solid fa-arrow-left"></i> Back to Login
                    </button>
                </div>
            </div>
        `;
    
        // 2. Re-bind the submit event listener
        // Because the old form was deleted, we must attach the listener to the new one
        const newForm = document.getElementById('forgotPasswordForm');
        const redirectToLogin = document.getElementById('backToLogin');
        if (newForm) {
            newForm.addEventListener('submit', handleForgotSubmit);
        }
        if (redirectToLogin) {
            redirectToLogin.addEventListener('click', (e) => {
                window.location.href = signInUrl;
            });
        }
        
    }
    
    function resetResendButton(buttonElement, resendTextEl) {
        if (buttonElement) buttonElement.disabled = false;
        if (resendTextEl) {
            resendTextEl.innerHTML = `Resend Token`;
            resendTextEl.classList.remove('text-slate-400', 'cursor-not-allowed');
            resendTextEl.classList.add('text-cyan-600', 'dark:text-cyan-300');
        }
    }
    
    function startResendCooldown(duration, buttonElement, resendTextEl){
        let timer = duration, minutes, seconds;
        if (resendInterval) {
            clearInterval(resendInterval);
            resendInterval = null;
        }
        
        resendInterval = setInterval(()=>{
            minutes = parseInt(timer / 60, 10);
            seconds = parseInt(timer % 60, 10);

            minutes = minutes < 10 ? "0" + minutes : minutes;
            seconds = seconds < 10 ? "0" + seconds : seconds;
            if (resendTextEl) {
                resendTextEl.innerHTML = `Wait for <span class="text-xl"> ${minutes}m : ${seconds}s </span> to resend token`;
            }
            timer--;
            
            if(timer < 0){
                clearInterval(resendInterval);
                resendInterval = null;
                resetResendButton(buttonElement, resendTextEl);
            }
        }, 1000);
        
    }
    
    // Resend Token
    async function resendToken(email, el){
        let buttonElement = el.currentTarget || el.target.closest('button');
        let resendTextEl = buttonElement?.querySelector('#resendText');

        if(!buttonElement || !resendTextEl) return;
        if(!email){
            showSnackbar('Something went wrong. Reload and try again.', 'red');
            return;
        }
        
        // prevent double click on the real <button>
        if(buttonElement.disabled) return;
        
        buttonElement.disabled = true;
        resendTextEl.innerHTML = `<i class="fas fa-spinner fa-spin mr-[1px]"></i> Sending...`;
        resendTextEl.classList.remove('text-cyan-600', 'dark:text-cyan-300');
        resendTextEl.classList.add('text-slate-400', 'cursor-not-allowed');
        
        try{
            let data = await requestPassword(email);
            if(data?.responseCategory == '200'){
                showSnackbar('New code sent to your email!', 'green');
                startResendCooldown(120, buttonElement, resendTextEl);
            }else{
                showSnackbar(data?.responseResult || 'Failed to resend code', 'red');
                resetResendButton(buttonElement, resendTextEl);
            }
        }catch(error){
            console.error("The real error is:", error);
            showSnackbar('Network error while resending', 'red');
            resetResendButton(buttonElement, resendTextEl);
        }
    }
    // final submit to reset password
    async function handleFinalPasswordSubmit(email, token) {
        const form = document.getElementById('finalResetForm');
        
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const password = document.getElementById('resetPassword').value;
            const confirm = document.getElementById('confirmResetPassword').value;
    
            if (password !== confirm) {
                showSnackbar('Passwords do not match', 'red');
                return;
            }
    
            const btn = document.getElementById('finalResetBtn');
            core.setButtonLoading(btn, true, 'Saving...');
    
            try {
                const data = await core.request('/users/reset-password', {
                    method: 'POST',
                    useCsrf: true,
                    body: { email, token, password }
                });
                if (data.responseCategory === "200") {
                    showSnackbar('Password updated! Redirecting...', 'green');
                    // Redirect back to the main login page after 2 seconds
                    setTimeout(() => window.location.href = signInUrl, 2000);
                } else {
                    showSnackbar(data.responseResult || 'Reset failed', 'red');
                }
            } catch (err) {
                showSnackbar('Network error', 'red');
                
            }finally{
                core.setButtonLoading(btn, false);
            }
        });
    } 
    // heler function to send request to the server
    async function requestPassword(email){
        // NOTE: We don't wait for a "user found" response to show success.
        return await core.request('/users/request-password-reset', {
            method: 'POST',
            useCsrf: true,
            timeout: 30000,
            checkOk: true,
            body: { email: email }
        });
    }
    
    document.addEventListener('click', function(e){
        let btn = e.target.closest('#forgotPasswordPage');
        if(!btn) return;
        e.preventDefault();
        renderForgotPasswordPage();
    })

    // Initialize
    if (elements.forgotForm) {
        elements.forgotForm.addEventListener('submit', handleForgotSubmit);
    }
})();
