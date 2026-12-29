(function () {
  const theme = (window.LT_THEME = window.LT_THEME || {});
  theme.modules = theme.modules || {};

  theme.modules.builder = async function () {
    const pageEl = document.getElementById("lt-builder-page");
    if (!pageEl) return;

    const cfg = theme.config || {};
    const escapeHtml = theme.escapeHtml || ((s) => String(s ?? ""));
    const { ltSecureFetch, buildApiUrl, resolveAvatarUrl } = theme.api || {};

    const getProductTypeMeta = (type) => {
      const t = String(type || "module").toLowerCase();
      if (t === "theme") {
        return {
          label: "Theme",
          cls: "bg-orange-500/15 text-orange-300 border-orange-500/30",
        };
      }
      if (t === "plugin") {
        return {
          label: "Plugin",
          cls: "bg-pink-500/15 text-pink-300 border-pink-500/30",
        };
      }
      return {
        label: "Module",
        cls: "bg-blue-500/15 text-blue-300 border-blue-500/30",
      };
    };

    const params = new URLSearchParams(window.location.search);
    const rawHandle = (params.get("handle") || params.get("builder") || "").trim();
    const builderId = (params.get("id") || "").trim();

    let dataset = {};
    try {
      const dsEl = document.getElementById("lt-builder-dataset");
      if (dsEl?.textContent) dataset = JSON.parse(dsEl.textContent);
    } catch (_) {}

    let contributor = null;
    let projects = [];

    if (builderId && ltSecureFetch && buildApiUrl) {
      if (window.LtLoader && typeof window.LtLoader.hydrate === "function") {
        window.LtLoader.hydrate(pageEl);
      }
      try {
        const endpoint = buildApiUrl(`/products/users?userId=${encodeURIComponent(builderId)}`);
        const res = await ltSecureFetch(endpoint);
        if (res.ok) {
          const json = await res.json();
          const data = json?.responseData;
          if (Array.isArray(data)) {
            projects = data;
          } else if (data && typeof data === "object") {
            contributor = data.user || data.builder || data.contributor || null;
            projects = Array.isArray(data.products) ? data.products : [];
          }
        }
      } catch (_) {}
    }

    if (!projects.length && Array.isArray(dataset.products)) {
      projects = dataset.products;
    }
    if (!contributor && dataset.user) {
      contributor = dataset.user;
    }

    const displayName = contributor?.name || rawHandle.replace(/^@/, "") || "MarketHub Builder";
    const displayHandle =
      contributor?.handle ||
      (rawHandle ? (rawHandle.startsWith("@") ? rawHandle : `@${rawHandle}`) : "@builder");
    const initials =
      displayName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || "")
        .join("") || "LT";

    const nameEl = document.getElementById("builder-name");
    const handleEl = document.getElementById("builder-handle");
    const bioEl = document.getElementById("builder-bio");
    const ghLink = document.getElementById("builder-github-link");
    const tierBadge = document.getElementById("builder-tier-badge");
    const avatarImg = document.getElementById("builder-avatar-img");
    const avatarFallback = document.getElementById("builder-avatar-fallback");
    const username = contributor?.githubUsername?.trim().replace(/^@+/, "");

    if (nameEl) nameEl.textContent = displayName;
    if (handleEl) handleEl.textContent = displayHandle;
    if (bioEl) {
      bioEl.textContent =
        contributor?.bio ||
        "Independent LifeTech OCMS builder publishing modular packages on MarketHub.";
    }
    if (ghLink && username) {
      ghLink.href = `https://github.com/${encodeURIComponent(username)}`;
    }
    if (tierBadge && contributor?.tier) tierBadge.textContent = contributor.tier;
    if (avatarFallback) avatarFallback.textContent = initials;
    if (avatarImg && contributor?.avatarUrl) {
      avatarImg.src = resolveAvatarUrl
        ? resolveAvatarUrl(contributor.avatarUrl, cfg.siteHostAddress)
        : contributor.avatarUrl;
      avatarImg.onload = () => {
        avatarImg.classList.remove("hidden");
        avatarFallback?.classList.add("hidden");
      };
    }

    const modCount =
      projects.filter((p) => String(p.productType || "").toLowerCase() === "module").length ||
      Number(contributor?.modules || 0);
    const thmCount =
      projects.filter((p) => String(p.productType || "").toLowerCase() === "theme").length ||
      Number(contributor?.themes || 0);
    const plgCount =
      projects.filter((p) => String(p.productType || "").toLowerCase() === "plugin").length ||
      Number(contributor?.plugins || 0);
    const totalCount =
      projects.length ||
      Number(contributor?.totalProducts || modCount + thmCount + plgCount);

    const setStat = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };
    setStat("builder-stat-total", totalCount);
    setStat("builder-stat-modules", modCount);
    setStat("builder-stat-themes", thmCount);
    setStat("builder-stat-plugins", plgCount);

    const grid = document.getElementById("builder-projects-grid");
    const searchInput = document.getElementById("builder-project-search");
    let activeType = "all";

    const renderProjects = () => {
      if (!grid) return;
      const q = (searchInput?.value || "").trim().toLowerCase();
      const filtered = projects.filter((p) => {
        const pType = String(p.productType || "module").toLowerCase();
        const typeOk = activeType === "all" || pType === activeType;
        const textOk =
          !q ||
          String(p.productName || "").toLowerCase().includes(q) ||
          String(p.productTitle || "").toLowerCase().includes(q) ||
          String(p.shortDescription || "").toLowerCase().includes(q);
        return typeOk && textOk;
      });

      if (!filtered.length) {
        grid.innerHTML = `<div class="col-span-full py-12 text-center text-sm font-mono text-slate-400">No projects matched your filter.</div>`;
        return;
      }

      grid.innerHTML = filtered
        .map((p) => {
          const meta = getProductTypeMeta(p.productType);
          const pName = escapeHtml(p.productName || "Package");
          const pTitle = escapeHtml(p.productTitle || p.productName || "");
          const pDesc = escapeHtml(
            p.shortDescription || "LifeTech OCMS MarketHub package.",
          );
          const pCore = escapeHtml(p.supportedCoreVersion || "2.8+");
          const isPaid = String(p.paymentCategory || "").toLowerCase() === "paid";
          const priceLabel = isPaid && p.productPrice ? `₦${escapeHtml(p.productPrice)}` : "Free";
          const productUrl = `${cfg.siteHostAddress}/product-details?${encodeURIComponent(p.productType || "module")}=${encodeURIComponent(p.productSlug || "")}`;

          return `
            <a href="${escapeHtml(productUrl)}" target="_self" rel="noopener noreferrer" class="spotlight-card group rounded-2xl p-5 border border-white/10 hover:border-cyan-400/40 transition flex flex-col justify-between">
              <div>
                <div class="flex items-center justify-between gap-2">
                  <span class="px-2.5 py-0.5 rounded-lg text-[11px] font-mono border ${meta.cls}">${meta.label}</span>
                  <span class="text-[11px] font-mono text-slate-400">v${pCore}</span>
                </div>
                <h3 class="mt-3 font-display font-bold text-lg text-white group-hover:text-cyan-300 transition truncate">${pName}</h3>
                ${pTitle && pTitle !== pName ? `<p class="text-xs text-slate-400 truncate mt-0.5">${pTitle}</p>` : ""}
                <p class="mt-2.5 text-xs text-slate-400 leading-relaxed line-clamp-3">${pDesc}</p>
              </div>
              <div class="mt-5 pt-3 border-t border-white/10 flex items-center justify-between text-xs font-mono">
                <span class="${isPaid ? "text-amber-300" : "text-emerald-400"}">${priceLabel}</span>
                <span class="text-cyan-300 group-hover:translate-x-0.5 transition inline-flex items-center gap-1">
                  Product Details <i class="fa-solid fa-arrow-right text-[10px]"></i>
                </span>
              </div>
            </a>`;
        })
        .join("");
    };

    renderProjects();
    searchInput?.addEventListener("input", renderProjects);
    document.querySelectorAll(".builder-type-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeType = btn.dataset.projectType || "all";
        document.querySelectorAll(".builder-type-btn").forEach((b) => {
          b.className =
            "builder-type-btn px-3 py-1.5 rounded-lg text-slate-400 hover:text-white transition cursor-pointer";
        });
        btn.className =
          "builder-type-btn px-3 py-1.5 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 transition cursor-pointer";
        renderProjects();
      });
    });
  };
})();
