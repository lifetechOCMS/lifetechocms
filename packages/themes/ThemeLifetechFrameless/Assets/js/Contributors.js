(function () {
  const theme = (window.LT_THEME = window.LT_THEME || {});
  theme.modules = theme.modules || {};

  theme.modules.contributors = function () {
    const row1 = document.getElementById("lt-contributors-row-1");
    const row2 = document.getElementById("lt-contributors-row-2");
    const directoryGrid = document.getElementById("lt-contributors-grid");
    if (!row1 && !row2 && !directoryGrid) return;

    const cfg = theme.config || {};
    const escapeHtml = theme.escapeHtml || ((s) => String(s ?? ""));
    const { ltSecureFetch, resolveAvatarUrl, buildApiUrl } = theme.api || {};
    const attachSpotlightListeners = theme.ui?.attachSpotlightListeners || (() => {});

    const defaultContributors = [
      {
        name: "Ajayi Abolore",
        handle: "@ajayi-abolore",
        avatar: "https://github.com/ajayi-abolore.png",
        bio: "Architect of LifeTech OCMS core security, PDO database layers, and flagship MarketHub solutions.",
        modules: 8,
        themes: 3,
        plugins: 4,
        solutions: 5,
        featured: ["MdLt", "MdBlog", "ThemeLifeTech"],
        github: "https://github.com/ajayi-abolore",
      },
      {
        name: "Adedayo Adetunji",
        handle: "@adedayo-ui",
        avatar: "",
        bio: "Responsive Tailwind themes, dark-glass design systems, and modular frontend components.",
        modules: 3,
        themes: 6,
        plugins: 3,
        solutions: 2,
        featured: ["ThemeLifetechFrameless", "PlgMyGsap"],
        github: "https://github.com/lifetechOCMS",
      },
      {
        name: "Tunde Bakare",
        handle: "@tbakare-dev",
        avatar: "",
        bio: "Payment gateway integrations and automated invoicing solutions for SaaS teams.",
        modules: 5,
        themes: 0,
        plugins: 3,
        solutions: 3,
        featured: ["MdPayFlow", "PlgMySweetalert"],
        github: "https://github.com/lifetechOCMS",
      },
      {
        name: "Chidinma Okafor",
        handle: "@chidi-builds",
        avatar: "",
        bio: "Rich-text editors, LMS quiz engines, and accessible classroom themes for OGITECH.",
        modules: 4,
        themes: 2,
        plugins: 3,
        solutions: 1,
        featured: ["MdNcsQuiz", "PlgMyQuill"],
        github: "https://github.com/lifetechOCMS",
      },
      {
        name: "Ibrahim Musa",
        handle: "@imusa-api",
        avatar: "",
        bio: "REST API bridges, JWT token rotation helpers, and headless CMS connectors.",
        modules: 4,
        themes: 0,
        plugins: 2,
        solutions: 1,
        featured: ["MdApiBridge", "PlgAuthGuard"],
        github: "https://github.com/lifetechOCMS",
      },
      {
        name: "Kemi Adeyemi",
        handle: "@kemi-studio",
        avatar: "",
        bio: "Editorial blog themes and SEO-first landing templates for creators.",
        modules: 1,
        themes: 4,
        plugins: 1,
        solutions: 0,
        featured: ["ThemeRubicBlog", "ThemeStarter"],
        github: "https://github.com/lifetechOCMS",
      },
      {
        name: "Samuel Ogunleye",
        handle: "@sam-og",
        avatar: "",
        bio: "Email dispatchers, SMTP queue workers, and notification plugins.",
        modules: 2,
        themes: 0,
        plugins: 3,
        solutions: 0,
        featured: ["PlgMail", "MdQueue"],
        github: "https://github.com/lifetechOCMS",
      },
      {
        name: "Grace Eze",
        handle: "@grace-react",
        avatar: "",
        bio: "React island bindings and interactive dashboard widgets for LifeTech OCMS.",
        modules: 1,
        themes: 2,
        plugins: 3,
        solutions: 0,
        featured: ["ThemeLtReactTest", "ThemeRjReactDemo"],
        github: "https://github.com/lifetechOCMS",
      },
    ];

    const getCounts = (c) => ({
      modules: Number(c.modules || 0),
      themes: Number(c.themes || 0),
      plugins: Number(c.plugins || 0),
      solutions: Number(c.solutions || 0),
    });

    const getTotal = (c) => {
      if (c.totalProducts != null) return Number(c.totalProducts);
      const { modules, themes, plugins, solutions } = getCounts(c);
      return modules + themes + plugins + solutions;
    };

    const getContributorTier = (c) => {
      const { modules, themes, solutions } = getCounts(c);
      const total = getTotal(c);
      const label =
        c.tier ||
        (solutions >= 5 && modules >= 3 && themes >= 2
          ? "Core Architect"
          : solutions >= 3 || total >= 12
            ? "Master Builder"
            : total >= 7
              ? "Top Builder"
              : total >= 3
                ? "Verified"
                : "Builder");
      const styles = {
        "Core Architect": "bg-amber-500/15 text-amber-300 border-amber-500/30",
        "Master Builder": "bg-purple-500/15 text-purple-300 border-purple-500/30",
        "Top Builder": "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
        Verified: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
        Builder: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
      };
      return {
        label,
        cls: styles[label] || styles.Builder,
      };
    };

    const getInitials = (name) =>
      String(name || "LT")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || "")
        .join("") || "LT";

    const renderContributorCard = (c, isDirectory = false) => {
      const counts = getCounts(c);
      const total = getTotal(c);
      const name = escapeHtml(c.name);
      const handle = escapeHtml(c.handle || "@builder");
      const tierInfo = getContributorTier(c);
      const bio = escapeHtml(c.bio || "");
      const initials = escapeHtml(getInitials(c.name));
      const avatarSrc = resolveAvatarUrl
        ? resolveAvatarUrl(c.avatar, cfg.siteHostAddress)
        : c.avatar;
      const avatarHtml = c.avatar
        ? `<img src="${escapeHtml(avatarSrc)}" alt="${name}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" class="w-11 h-11 rounded-xl object-cover border border-cyan-400/30 shrink-0" />
           <div style="display:none" class="w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-600 text-[#070B14] font-display font-bold text-sm items-center justify-center shrink-0">${initials}</div>`
        : `<div class="w-11 h-11 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-display font-bold text-sm flex items-center justify-center shrink-0">${initials}</div>`;

      const featuredHtml =
        isDirectory && Array.isArray(c.featured) && c.featured.length
          ? `<div class="mt-3 flex flex-wrap gap-1.5">${c.featured
              .map(
                (pkg) =>
                  `<span class="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[10px] font-mono text-slate-300">${escapeHtml(pkg)}</span>`,
              )
              .join("")}</div>`
          : "";

      const wrapperClass = isDirectory
        ? "spotlight-card rounded-2xl p-5 flex flex-col justify-between h-full"
        : "spotlight-card rounded-2xl p-5 w-[310px] sm:w-[340px] shrink-0 flex flex-col justify-between";

      const siteHost = (cfg.siteHostAddress || "").replace(/\/$/, "");
      const builderHandleParam = encodeURIComponent(c.handle || c.name || "");
      const builderIdParam = encodeURIComponent(c.lt_id || c.ltId || c.userId || c.id || "");
      const builderUrl = `${siteHost}/ThemeLifetechFrameless/Builder?handle=${builderHandleParam}${builderIdParam ? `&id=${builderIdParam}` : ""}`;
      return `
        <article class="${wrapperClass}">
          <div>
            <div class="flex items-start justify-between gap-2.5">
              <div class="flex items-center gap-3 min-w-0">
                ${avatarHtml}
                <div class="min-w-0">
                  <h3 class="font-display font-bold text-base text-white truncate">${name}</h3>
                  <span class="text-xs font-mono text-slate-400 block truncate">${handle}</span>
                </div>
              </div>
              <span class="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-mono border ${tierInfo.cls}">${escapeHtml(tierInfo.label)}</span>
            </div>

            <div class="mt-4 p-2.5 rounded-xl bg-[#070B14] border border-white/10 flex flex-col gap-1">
              <span class="text-xs font-mono text-cyan-300 font-semibold">${total} MarketHub Products</span>
              <span class="text-[10px] font-mono text-slate-400">${counts.modules} Md* • ${counts.themes} Theme* • ${counts.plugins} Plg* • ${counts.solutions} Sol*</span>
            </div>

            ${isDirectory && bio ? `<p class="mt-3 text-xs text-slate-400 leading-relaxed">${bio}</p>` : ""}
            ${featuredHtml}
          </div>

          <div class="mt-4 pt-3 border-t border-white/10 flex items-center justify-end text-xs font-mono">
            <a href="${escapeHtml(builderUrl)}" class="text-cyan-300 hover:text-cyan-200 transition">
              View Products →
            </a>
          </div>
        </article>`;
    };

    const buildMarqueeTrack = (items) => {
      if (!items.length) return "";
      const padded = [...items];
      while (padded.length < 4) {
        padded.push(...items);
      }
      const html = padded.map((c) => renderContributorCard(c, false)).join("");
      return html + html;
    };

    const renderAllContributors = (list, summary = null) => {
      const totalBuildersEl = document.getElementById("contributors-total-builders");
      const totalProductsEl = document.getElementById("contributors-total-products");
      if (totalBuildersEl) {
        totalBuildersEl.textContent = String(
          summary?.total_contributors ?? list.length,
        );
      }
      if (totalProductsEl) {
        totalProductsEl.textContent = String(
          summary?.total_products ??
            list.reduce((sum, c) => sum + getTotal(c), 0),
        );
      }

      if (row1) {
        const half1 = list.filter((_, i) => i % 2 === 0);
        row1.innerHTML = buildMarqueeTrack(half1.length ? half1 : list);
      }
      if (row2) {
        const half2 = list.filter((_, i) => i % 2 === 1);
        row2.innerHTML = buildMarqueeTrack(half2.length ? half2 : list);
      }

      let activeType = "all";
      let searchQuery = "";
      let sortBy = "products";

      const renderDirectoryGrid = () => {
        if (!directoryGrid) return;
        const q = searchQuery.trim().toLowerCase();
        const filtered = list
          .filter((c) => {
            const counts = getCounts(c);
            if (activeType === "modules" && !(counts.modules > 0)) return false;
            if (activeType === "themes" && !(counts.themes > 0)) return false;
            if (activeType === "plugins" && !(counts.plugins > 0)) return false;
            if (activeType === "solutions" && !(counts.solutions > 0)) return false;
            if (!q) return true;
            return (
              c.name.toLowerCase().includes(q) ||
              (c.handle || "").toLowerCase().includes(q) ||
              (c.bio || "").toLowerCase().includes(q) ||
              (c.featured || []).some((f) => f.toLowerCase().includes(q))
            );
          })
          .sort((a, b) =>
            sortBy === "name"
              ? a.name.localeCompare(b.name)
              : getTotal(b) - getTotal(a),
          );

        directoryGrid.innerHTML = filtered.length
          ? filtered.map((c) => renderContributorCard(c, true)).join("")
          : `<div class="col-span-full text-center py-10 text-sm font-mono text-slate-400">No contributors matched your filter.</div>`;

        attachSpotlightListeners();
      };

      renderDirectoryGrid();
      attachSpotlightListeners();

      document
        .getElementById("contrib-search")
        ?.addEventListener("input", (e) => {
          searchQuery = e.target.value || "";
          renderDirectoryGrid();
        });

      document
        .getElementById("contrib-sort")
        ?.addEventListener("change", (e) => {
          sortBy = e.target.value || "products";
          renderDirectoryGrid();
        });

      document.querySelectorAll(".contrib-type-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeType = btn.dataset.contribType || "all";
          document.querySelectorAll(".contrib-type-btn").forEach((b) => {
            b.className =
              "contrib-type-btn px-3 py-1.5 rounded-lg text-slate-400 hover:text-white transition";
          });
          btn.className =
            "contrib-type-btn px-3 py-1.5 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 transition";
          renderDirectoryGrid();
        });
      });
    };

    const showcase = document.getElementById("lt-contributors-showcase");
    const rawEndpoint =
      directoryGrid?.dataset.contributorsEndpoint ||
      showcase?.dataset.contributorsEndpoint ||
      "";
    const endpoint = buildApiUrl ? buildApiUrl(rawEndpoint) : rawEndpoint;

    if (endpoint && ltSecureFetch) {
      ltSecureFetch(endpoint)
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          const payload = json?.responseData || json?.data || json;
          const rows = Array.isArray(payload)
            ? payload
            : payload?.contributors;
          renderAllContributors(
            Array.isArray(rows) && rows.length ? rows : defaultContributors,
            payload?.summary || null,
          );
        })
        .catch(() => renderAllContributors(defaultContributors));
    } else {
      renderAllContributors(defaultContributors);
    }
  };
})();
