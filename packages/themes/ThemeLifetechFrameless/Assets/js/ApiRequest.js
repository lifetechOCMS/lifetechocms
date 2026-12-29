(function () {
  const theme = (window.LT_THEME = window.LT_THEME || {});
  const cfg = theme.config || {};

  const TokenManager = {
    getTokenName() {
      return cfg.tokenName || "";
    },

    clearToken() {
      const tokenName = this.getTokenName();
      if (tokenName) localStorage.removeItem(tokenName);
    },

    getCachedToken() {
      const tokenName = this.getTokenName();
      return (tokenName ? localStorage.getItem(tokenName) : null) || null;
    },
  };

  async function ltSecureFetch(url, options = {}, useBearer = false) {
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      options.timeout || 4500,
    );

    const bearer = useBearer ? TokenManager.getCachedToken() : false;
    const headers = {
      Accept: "application/json",
      ...(cfg.csrfToken ? { "X-CSRF-TOKEN": cfg.csrfToken } : {}),
      ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
      ...(options.headers || {}),
    };

    try {
      const response = await fetch(url, {
        ...options,
        credentials: "include",
        signal: controller.signal,
        headers,
      });

      clearTimeout(timeout);
      return response;
    } catch (err) {
      clearTimeout(timeout);
      throw err;
    }
  }

  function buildApiUrl(path) {
    if (!path) return "";
    if (/^https?:\/\//i.test(path)) return path;
    if (!cfg.baseUrl) return path;
    return `${cfg.baseUrl}${path.startsWith("/") ? path : `/${path}`}`;
  }

  function resolveAvatarUrl(avatarUrl, basePath = cfg.siteHostAddress || "") {
    if (!avatarUrl) return `${basePath}/storage/media/no_image.jgp`;
    if (/^(https?:)?\/\//i.test(avatarUrl)) return avatarUrl;
    const cleanBase = String(basePath).replace(/\/+$/, "");
    const cleanPath = String(avatarUrl).replace(/^\/+/, "");
    return `${cleanBase}/${cleanPath}`;
  }

  theme.api = {
    TokenManager,
    ltSecureFetch,
    buildApiUrl,
    resolveAvatarUrl,
  };

  // Global aliases for compatibility
  window.ltSecureFetch = ltSecureFetch;
  window.ltTokenManager = TokenManager;
})();
