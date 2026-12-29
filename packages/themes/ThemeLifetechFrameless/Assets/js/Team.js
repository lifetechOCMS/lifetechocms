(function () {
  const theme = (window.LT_THEME = window.LT_THEME || {});
  theme.modules = theme.modules || {};

  theme.modules.team = function () {
    const cfg = theme.config || {};
    const escapeHtml = theme.escapeHtml || ((s) => String(s ?? ""));
    const { ltSecureFetch } = theme.api || {};
    const attachSpotlightListeners = theme.ui?.attachSpotlightListeners || (() => {});

    // 2. Team Directory: Filtering & Dynamic /render/cards Hydration
    function initTeamSection() {
      const teamGrid = document.getElementById("lt-team-grid");
      if (!teamGrid) return;

      const prevBtn = document.getElementById("team-prev-btn");
      const nextBtn = document.getElementById("team-next-btn");

      const updateTeamControls = () => {
        const allCards = Array.from(teamGrid.querySelectorAll(".team-card"));
        const activeCount = allCards.filter(
          (c) => (c.dataset.teamStatus || "active").toLowerCase() === "active",
        ).length;
        const inactiveCount = allCards.length - activeCount;

        const setFilterCount = (filter, count) => {
          const el = document.querySelector(
            `[data-team-filter="${filter}"] .team-count`,
          );
          if (el) el.textContent = `(${count})`;
        };
        setFilterCount("all", allCards.length);
        setFilterCount("active", activeCount);
        setFilterCount("inactive", inactiveCount);

        if (prevBtn && nextBtn) {
          const overflows = teamGrid.scrollWidth > teamGrid.clientWidth + 4;
          prevBtn.disabled = !overflows || teamGrid.scrollLeft <= 4;
          nextBtn.disabled =
            !overflows ||
            teamGrid.scrollLeft + teamGrid.clientWidth >=
              teamGrid.scrollWidth - 4;
        }
      };

      const scrollTeamBy = (dir) => {
        const firstVisible = teamGrid.querySelector(".team-card:not(.hidden)");
        const step = firstVisible
          ? firstVisible.getBoundingClientRect().width + 20
          : 340;
        teamGrid.scrollBy({ left: dir * step, behavior: "smooth" });
      };

      prevBtn?.addEventListener("click", () => scrollTeamBy(-1));
      nextBtn?.addEventListener("click", () => scrollTeamBy(1));
      teamGrid.addEventListener("scroll", updateTeamControls, { passive: true });
      window.addEventListener("resize", updateTeamControls);

      const defaultTeamMembers = [
        {
          full_name: "Ajayi Abolore",
          title: "CEO & Founder",
          short_bio:
            "M.Sc. Data Analytics with Management @ BPP University London. Visionary leader with 10+ years of experience in web development and CMS platforms.",
          category: "Architecture & Core",
          is_enabled: 1,
          displayOrder: 1,
          image1: "https://github.com/ajayi-abolore.png",
          github: "https://github.com/ajayi-abolore",
          linkedin: "https://www.linkedin.com/in/abolore-ajayi/",
          twitter: "https://x.com/AjayiAbolore",
        },
        {
          full_name: "Adedayo Adetunji",
          title: "Frontend Engineer",
          short_bio:
            "Specializing in responsive, accessible, and scalable web applications, modular theme systems, and modern UI engineering.",
          category: "UI Systems & ThemeLifeTech",
          is_enabled: 1,
          displayOrder: 2,
          image1: "",
          github: "https://github.com/lifetechOCMS",
          linkedin: "https://www.linkedin.com",
        },
        {
          full_name: "Houha Albert Ayomide",
          title: "Media Producer",
          short_bio:
            "Innovative media professional dedicated to blending visual storytelling with technical clarity across the LifeTech ecosystem.",
          category: "Developer Media & Content",
          is_enabled: 1,
          displayOrder: 3,
          image1: "",
          linkedin: "https://www.linkedin.com",
          twitter: "https://x.com",
        },
        {
          full_name: "Durojaiye Emmanuel",
          title: "Chief Technology Officer",
          short_bio:
            "Passionate about building high-performing engineering teams, resilient infrastructure, and future-ready platforms.",
          category: "Past • Platform Engineering",
          is_enabled: 0,
          displayOrder: 4,
          image1: "",
          github: "https://github.com/lifetechOCMS",
          linkedin: "https://www.linkedin.com",
        },
        {
          full_name: "Lawal Ahmed",
          title: "Project Manager",
          short_bio:
            "Strategic thinker ensuring LifeTech deliverables align with developer needs and exceed quality expectations.",
          category: "Past • Product Strategy",
          is_enabled: 0,
          displayOrder: 5,
          image1: "",
          linkedin: "https://www.linkedin.com",
          twitter: "https://x.com",
        },
      ];

      let activeTeamFilter = "all";

      const applyTeamFilter = () => {
        teamGrid.querySelectorAll(".team-card").forEach((card) => {
          const status = (card.dataset.teamStatus || "active").toLowerCase();
          const show = activeTeamFilter === "all" || status === activeTeamFilter;
          card.classList.toggle("hidden", !show);
        });
        requestAnimationFrame(updateTeamControls);
      };

      // Fixed hardcoded production URL -> derived dynamically from cfg.baseUrl
      const endpoint = cfg.baseUrl
        ? `${cfg.baseUrl}/render/cards/ThemeLifetechFrameless/team`
        : "";

      const getInitials = (name) =>
        String(name || "LT")
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() || "")
          .join("") || "LT";

      const buildSocialHtml = (member) => {
        const links = [
          { url: member.github, icon: "fa-brands fa-github", label: "GitHub" },
          { url: member.linkedin, icon: "fa-brands fa-linkedin-in", label: "LinkedIn" },
          { url: member.twitter, icon: "fa-brands fa-x-twitter", label: "X" },
          { url: member.facebook, icon: "fa-brands fa-facebook-f", label: "Facebook" },
          { url: member.instagram, icon: "fa-brands fa-instagram", label: "Instagram" },
          { url: member.youtube, icon: "fa-brands fa-youtube", label: "YouTube" },
          { url: member.website, icon: "fa-solid fa-globe", label: "Website" },
        ].filter((s) => s.url && s.url !== "#");

        if (!links.length) return "";
        return links
          .map(
            (s) => `
            <a href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(member.full_name || "Team")} ${s.label}"
              class="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-slate-300 hover:text-cyan-300 hover:border-cyan-400/40 transition">
              <i class="${s.icon} text-xs"></i>
            </a>`,
          )
          .join("");
      };

      const resolveTeamImage = (rawImg) => {
        if (!rawImg) return "";
        if (/^https?:\/\//i.test(rawImg)) return rawImg;
        if (cfg.siteHostAddress) {
          return `${cfg.siteHostAddress}/storage/media${rawImg}?v=${Date.now()}`;
        }
        return rawImg;
      };

      const renderTeamCards = (rows) => {
        const sorted = [...rows].sort(
          (a, b) => Number(a.displayOrder ?? 999) - Number(b.displayOrder ?? 999),
        );
        teamGrid.innerHTML = sorted
          .map((m) => {
            const rawName = m.full_name || "LifeTech Builder";
            const name = escapeHtml(rawName);
            const role = escapeHtml(m.customTitle || m.title || "Contributor");
            const strippedBio =
              m.bio && m.bio !== "<p><br></p>"
                ? String(m.bio).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
                : "";
            const about = escapeHtml(
              (m.short_bio || strippedBio || "LifeTech OCMS contributor.").trim(),
            );
            const isInactive = Number(m.is_enabled ?? 1) === 0;
            const tag = escapeHtml(
              m.badge ||
                m.category ||
                (isInactive ? "Past Contributor" : "Core Ecosystem"),
            );
            const statusKey = isInactive ? "inactive" : "active";
            const badgeHtml = isInactive
              ? `<span class="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono bg-rose-500/15 text-rose-300 border border-rose-500/30"><span class="w-2 h-2 rounded-full bg-rose-400"></span>Inactive</span>`
              : `<span class="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"><span class="relative flex h-2 w-2"><span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span><span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span></span>Active</span>`;
            const avatarDotHtml = isInactive
              ? `<span class="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-rose-500 border-2 border-[#0D1322]" title="Inactive"></span>`
              : `<span class="absolute -bottom-1 -right-1 flex h-3.5 w-3.5" title="Active"><span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span><span class="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-400 border-2 border-[#0D1322]"></span></span>`;
            const initials = escapeHtml(getInitials(rawName));
            const imgSrc = resolveTeamImage(m.image || m.image1 || "");
            const avatarHtml = imgSrc
              ? `<img src="${escapeHtml(imgSrc)}" alt="${name}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" class="w-14 h-14 rounded-2xl object-cover border border-white/15" />
                 <div style="display:none" class="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-400 to-indigo-600 text-[#070B14] font-display font-bold text-lg items-center justify-center">${initials}</div>`
              : `<div class="w-14 h-14 rounded-2xl bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 font-display font-bold text-lg flex items-center justify-center">${initials}</div>`;

            return `
              <article data-team-status="${statusKey}" class="team-card spotlight-card shrink-0 w-[85vw] sm:w-[340px] md:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)] snap-start rounded-2xl p-6 flex flex-col justify-between ${isInactive ? "opacity-90" : ""}">
                <div>
                  <div class="flex items-start justify-between gap-3">
                    <div class="flex items-center gap-3.5 min-w-0">
                      <div class="relative shrink-0">
                        ${avatarHtml}
                        ${avatarDotHtml}
                      </div>
                      <div class="min-w-0">
                        <h3 class="font-display font-bold text-lg text-white truncate">${name}</h3>
                        <span class="text-xs font-mono text-cyan-300 block truncate">${role}</span>
                      </div>
                    </div>
                    ${badgeHtml}
                  </div>
                  <p class="mt-4 text-xs sm:text-sm text-slate-400 leading-relaxed">${about}</p>
                </div>
                <div class="mt-5 pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                  <span class="text-[11px] font-mono text-slate-400 truncate">${tag}</span>
                  <div class="flex items-center gap-2 shrink-0">${buildSocialHtml(m)}</div>
                </div>
              </article>`;
          })
          .join("");

        attachSpotlightListeners();
        applyTeamFilter();
      };

      document.querySelectorAll(".team-filter-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeTeamFilter = btn.dataset.teamFilter || "all";
          document.querySelectorAll(".team-filter-btn").forEach((b) => {
            b.className =
              "team-filter-btn px-3 py-1.5 rounded-lg text-slate-400 hover:text-white transition inline-flex items-center gap-1.5";
          });
          btn.className =
            "team-filter-btn px-3 py-1.5 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 transition inline-flex items-center gap-1.5";
          applyTeamFilter();
          teamGrid.scrollTo({ left: 0, behavior: "smooth" });
        });
      });

      renderTeamCards(defaultTeamMembers);

      if (endpoint && ltSecureFetch) {
        ltSecureFetch(endpoint)
          .then((res) => (res.ok ? res.json() : null))
          .then((json) => {
            const payload = json?.responseData || json?.data || json;
            const rows = Array.isArray(payload) ? payload : payload?.profiles;
            if (Array.isArray(rows) && rows.length > 0) {
              renderTeamCards(rows);
            }
          })
          .catch(() => {
            // Fallback dataset already rendered
          });
      }
    }
    initTeamSection();
  };
})();
