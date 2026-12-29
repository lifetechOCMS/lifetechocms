(function () {
  const theme = (window.LT_THEME = window.LT_THEME || {});
  theme.modules = theme.modules || {};

  theme.modules.services = function () {
    const cfg = theme.config || {};
    const escapeHtml = theme.escapeHtml || ((s) => String(s ?? ""));
    const { ltSecureFetch } = theme.api || {};
    const attachSpotlightListeners = theme.ui?.attachSpotlightListeners || (() => {});

    // 1. Resilient Services / Packages Feed
    const servicesGrid = document.getElementById("lt-react-services-feed");
    const statusBadge = document.getElementById("feed-status-badge");

    const defaultPackagesFeed = [
      {
        badge: "PACKAGE • MODULE",
        title: "Modular Business Logic (Md*)",
        desc: "Build isolated MVC & PDO database modules with clean role permissions and zero core modification.",
        color: "text-cyan-300",
      },
      {
        badge: "PACKAGE • THEME",
        title: "ThemeLifeTech & Default.html",
        desc: "Responsive Tailwind CSS themes powered by Layouts/Default.html and modular view composition.",
        color: "text-indigo-300",
      },
      {
        badge: "PACKAGE • PLUGIN",
        title: "@lifetechocms/react & Core Plugins",
        desc: "Extend frontend views with React islands, Tailwind utilities, and FontAwesome via Plg* packages.",
        color: "text-emerald-400",
      },
    ];

    function renderServicesCards(items, isFallback) {
      if (!servicesGrid) return;
      servicesGrid.innerHTML = items
        .map(
          (item) => `
          <article class="spotlight-card rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <span class="text-xs font-mono ${item.color || "text-cyan-300"}">${escapeHtml(item.badge)}</span>
              <h3 class="mt-2 font-display font-bold text-lg text-white">${escapeHtml(item.title)}</h3>
              <p class="mt-2 text-sm text-slate-400 leading-relaxed">${escapeHtml(item.desc)}</p>
            </div>
            <div class="mt-5 pt-3 border-t border-white/5 flex items-center justify-between text-xs font-mono text-slate-400">
              <span>CSRF + Bearer Ready</span>
              <span class="text-cyan-300">Inspect →</span>
            </div>
          </article>`,
        )
        .join("");

      attachSpotlightListeners();

      if (statusBadge) {
        statusBadge.innerHTML = isFallback
          ? `<span class="w-2 h-2 rounded-full bg-emerald-400"></span> Core Packages Active`
          : `<span class="w-2 h-2 rounded-full bg-emerald-400"></span> Live Hub Feed Synced`;
      }
    }

    async function initServicesFeed() {
      if (!servicesGrid || servicesGrid.dataset.reactMounted === "true") return;

      try {
        if (!cfg.baseUrl || !ltSecureFetch) throw new Error("API unavailable");
        const res = await ltSecureFetch(`${cfg.baseUrl}/posts?page=1&per_page=3`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const rows = json.data || json.responseData;
        if (!Array.isArray(rows) || rows.length === 0) {
          throw new Error("Empty payload");
        }

        renderServicesCards(
          rows.slice(0, 3).map((row) => ({
            badge: "HUB • LIVE UPDATE",
            title: row.title || "LifeTech Release",
            desc:
              row.content ||
              row.description ||
              "Modular update published to LifeTech OCMS.",
            color: "text-cyan-300",
          })),
          false,
        );
      } catch {
        renderServicesCards(defaultPackagesFeed, true);
      }
    }
    initServicesFeed();
  };
})();
