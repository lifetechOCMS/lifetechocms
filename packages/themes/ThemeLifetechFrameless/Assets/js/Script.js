
(function () {
  function initThemeLifeTech() {
  const cfg = window.LIFETECH_CONFIG || {};
  const BASEURL = cfg.baseUrl;
  const CSRF_TOKEN = cfg.csrfToken;
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  const escapeHtml = (str) =>
    String(str ?? "").replace(
      /[&<>"']/g,
      (ch) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[ch],
    );

  // =========================================================================
  // =========================================================================
  // 1. CSRF + LOGGED-IN USER BEARER TOKEN CLIENT
  // =========================================================================
  const TokenManager = {
    getTokenName() {
      return (
        cfg.tokenName ||
        (typeof ltTokenName !== "undefined" ? ltTokenName : "")
      );
    },

    clearToken() {
      const tokenName = this.getTokenName();
      if (tokenName) localStorage.removeItem(tokenName);
    },

    getCachedToken() {
      const tokenName = this.getTokenName();
      return (
        (tokenName ? localStorage.getItem(tokenName) : null) ||
        window.LT_CONFIG?.token ||
        null
      );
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
      ...(CSRF_TOKEN ? { "X-CSRF-TOKEN": CSRF_TOKEN } : {}),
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

  window.ltSecureFetch = ltSecureFetch;
  window.ltTokenManager = TokenManager;

  // =========================================================================
  // 2. HERO TYPEWRITER & CLEAR LOOP
  // =========================================================================
  function initHeroTypewriter() {
    const el = document.getElementById("hero-typewriter");
    if (!el) return;

    let words = [
      "Modules.",
      "Themes.",
      "Plugins.",
      "REST APIs.",
      "Web Systems.",
    ];
    try {
      const parsed = JSON.parse(el.dataset.typewriterWords || "[]");
      if (Array.isArray(parsed) && parsed.length) words = parsed;
    } catch {
      // Use default words
    }

    if (prefersReducedMotion) {
      el.textContent = words[0];
      return;
    }

    let wordIdx = 0;
    let charIdx = words[0].length;
    let isDeleting = true;

    function tick() {
      const currentWord = words[wordIdx];

      if (isDeleting) {
        charIdx--;
        el.textContent = currentWord.slice(0, Math.max(0, charIdx));
        if (charIdx <= 0) {
          isDeleting = false;
          wordIdx = (wordIdx + 1) % words.length;
          setTimeout(tick, 260);
          return;
        }
        setTimeout(tick, 45);
      } else {
        charIdx++;
        el.textContent = currentWord.slice(0, charIdx);
        if (charIdx >= currentWord.length) {
          isDeleting = true;
          setTimeout(tick, 1700);
          return;
        }
        setTimeout(tick, 85);
      }
    }

    setTimeout(tick, 1600);
  }
  initHeroTypewriter();

  // =========================================================================
  // 3. SUBTLE 3D WIREFRAME BACKGROUND (LIGHTWEIGHT & NOT OVER-ENGINEERED)
  // =========================================================================
  function initSubtle3DBackground() {
    const canvas = document.getElementById("lt-3d-canvas");
    if (!canvas || prefersReducedMotion) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let width = 0;
    let height = 0;
    let rafId = null;
    let isVisible = true;
    let phase = 0;
    let pointerX = 0;
    let pointerY = 0;
    let targetX = 0;
    let targetY = 0;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.clientHeight || canvas.parentElement?.clientHeight || 520;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);
    if (window.ResizeObserver) {
      new ResizeObserver(resize).observe(canvas);
    }

    const heroSection = document.getElementById("lt-hero-section") || canvas.parentElement;
    heroSection?.addEventListener("pointermove", (e) => {
      const rect = heroSection.getBoundingClientRect();
      targetX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 40;
      targetY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 24;
    });
    heroSection?.addEventListener("pointerleave", () => {
      targetX = 0;
      targetY = 0;
    });

    // Pause animation when hero scrolls offscreen
    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible && !rafId) loop();
      },
      { threshold: 0.05 },
    );
    observer.observe(canvas);

    function project3D(x, y, z) {
      const fov = 420;
      const zOffset = z + 400;
      const scale = fov / Math.max(80, zOffset);
      return {
        sx: width * 0.5 + (x + pointerX) * scale,
        sy: height * 0.54 + (y + pointerY) * scale,
        scale,
      };
    }

    function loop() {
      if (!isVisible) {
        rafId = null;
        return;
      }
      if (width === 0 || height === 0) {
        resize();
      }
      ctx.clearRect(0, 0, width, height);
      phase += 0.015;
      pointerX += (targetX - pointerX) * 0.06;
      pointerY += (targetY - pointerY) * 0.06;

      const cols = 14;
      const rows = 9;
      const spacing = 85;
      const points = [];

      for (let r = 0; r < rows; r++) {
        const rowPts = [];
        for (let c = 0; c < cols; c++) {
          const x = (c - (cols - 1) / 2) * spacing;
          const z = r * spacing;
          const waveY =
            Math.sin(c * 0.55 + phase) * 20 +
            Math.cos(r * 0.65 + phase * 0.8) * 15 +
            65;
          rowPts.push(project3D(x, waveY, z));
        }
        points.push(rowPts);
      }

      // Draw subtle perspective grid lines
      ctx.lineWidth = 1;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p = points[r][c];
          const alpha = Math.max(0.06, 0.36 * (1 - r / rows));
          ctx.strokeStyle = `rgba(56, 189, 248, ${alpha})`;

          if (c < cols - 1) {
            const right = points[r][c + 1];
            ctx.beginPath();
            ctx.moveTo(p.sx, p.sy);
            ctx.lineTo(right.sx, right.sy);
            ctx.stroke();
          }
          if (r < rows - 1) {
            const down = points[r + 1][c];
            ctx.beginPath();
            ctx.moveTo(p.sx, p.sy);
            ctx.lineTo(down.sx, down.sy);
            ctx.stroke();
          }

          // Glowing vertex node
          ctx.fillStyle = `rgba(34, 211, 238, ${Math.min(0.85, alpha * 2)})`;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, Math.max(1.2, p.scale * 2), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(loop);
    }
    loop();
  }
  initSubtle3DBackground();

  // =========================================================================
  // 4. ROLE-AWARE NAVIGATION HYDRATION (/menus/is-navigation)
  // =========================================================================
  function resolveMenuHref(item) {
    const raw = (item.routePath ?? "").trim();
    if (!raw) return `/`;
    if (
      raw === "#" ||
      raw.startsWith("#") ||
      raw.startsWith("http://") ||
      raw.startsWith("https://")
    ) {
      return raw;
    }
    const normalized = raw.isExternal ? raw : `${cfg.siteHostAddress}${raw}`;
    
    return normalized;
  }

  async function loadRoleNavigation() {
      
    const desktopNav = document.getElementById("desktop-nav-menu");
    const mobileNav = document.getElementById("mobile-nav-menu");
    if (!desktopNav || !mobileNav) return;

    try {
      const response = await ltSecureFetch(`${BASEURL}/menus/is-navigation`);
      if (!response.ok) return;
      const { responseData } = await response.json();
      if (!Array.isArray(responseData)) return;

      const navLinks = [
        { menuName: "Home", routePath: "/", target: "_self", children: [] },
        ...responseData,
      ];

      desktopNav.innerHTML = navLinks
        .map((item) => {
          const title = escapeHtml(item.menuName || item.title || "Link");
          const href = escapeHtml(resolveMenuHref(item));

          const target = item.target === "_blank" ? ' target="_blank" rel="noopener"' : "";
          const iconHtml = item.icon
            ? `<i class="${escapeHtml(item.icon)} mr-1.5 opacity-75"></i>`
            : "";
          const hasChildren =
            Array.isArray(item.children) && item.children.length > 0;
          if (!hasChildren) {
            return `<a href="${href}"${target} class="hover:text-cyan-300 transition-colors inline-flex items-center shrink-0 whitespace-nowrap">${iconHtml}${title}</a>`;
          }
          const subLinks = item.children
            .map((child) => {
              const cTitle = escapeHtml(child.menuName || child.title || "Link");
              const cHref = escapeHtml(resolveMenuHref(child));
              const cTarget =
                child.target === "_blank" ? ' target="_blank" rel="noopener"' : "";
              const cIcon = child.icon
                ? `<i class="${escapeHtml(child.icon)} mr-1.5 opacity-75"></i>`
                : "";
              return `<a href="${cHref}"${cTarget} class="block px-3.5 py-2 rounded-lg text-xs text-slate-300 hover:bg-white/5 hover:text-cyan-300 whitespace-nowrap">${cIcon}${cTitle}</a>`;
            })
            .join("");
          return `
            <div class="relative group shrink-0">
              <button type="button" class="inline-flex items-center gap-1.5 hover:text-cyan-300 transition-colors py-2 whitespace-nowrap">
                <span>${iconHtml}${title}</span>
                <i class="fa-solid fa-chevron-down text-[10px] opacity-70"></i>
              </button>
              <div class="lt-nav-dropdown invisible opacity-0 group-hover:visible group-hover:opacity-100 transition-all duration-150 fixed w-48 z-[60] pt-1">
                <div class="rounded-xl bg-[#0D1322] border border-white/10 p-1.5 shadow-2xl">
                  ${subLinks}
                </div>
              </div>
            </div>`;
        })
        .join("");

      const navLeftBtn = document.getElementById("nav-scroll-left");
      const navRightBtn = document.getElementById("nav-scroll-right");

      const syncDesktopNavAlignment = () => {
        const overflows = desktopNav.scrollWidth > desktopNav.clientWidth + 2;
        desktopNav.classList.toggle("justify-center", !overflows);
        desktopNav.classList.toggle("justify-start", overflows);

        if (navLeftBtn && navRightBtn) {
          const canLeft = overflows && desktopNav.scrollLeft > 4;
          const canRight =
            overflows &&
            desktopNav.scrollLeft + desktopNav.clientWidth <
              desktopNav.scrollWidth - 4;
          navLeftBtn.classList.toggle("hidden", !canLeft);
          navLeftBtn.classList.toggle("flex", canLeft);
          navRightBtn.classList.toggle("hidden", !canRight);
          navRightBtn.classList.toggle("flex", canRight);
        }
      };
      syncDesktopNavAlignment();
      window.addEventListener("resize", syncDesktopNavAlignment);
      desktopNav.addEventListener("scroll", syncDesktopNavAlignment, {
        passive: true,
      });
      desktopNav.addEventListener(
        "wheel",
        (e) => {
          if (
            desktopNav.scrollWidth > desktopNav.clientWidth + 2 &&
            Math.abs(e.deltaY) > Math.abs(e.deltaX)
          ) {
            e.preventDefault();
            desktopNav.scrollLeft += e.deltaY;
          }
        },
        { passive: false },
      );
      navLeftBtn?.addEventListener("click", () => {
        desktopNav.scrollBy({ left: -180, behavior: "smooth" });
      });
      navRightBtn?.addEventListener("click", () => {
        desktopNav.scrollBy({ left: 180, behavior: "smooth" });
      });

      desktopNav.querySelectorAll(".group").forEach((grp) => {
        const btn = grp.querySelector("button");
        const menu = grp.querySelector(".lt-nav-dropdown");
        if (!btn || !menu) return;
        const positionDropdown = () => {
          const r = btn.getBoundingClientRect();
          menu.style.left = `${Math.min(r.left, window.innerWidth - 208)}px`;
          menu.style.top = `${r.bottom}px`;
        };
        grp.addEventListener("mouseenter", positionDropdown);
        btn.addEventListener("focus", positionDropdown);
      });

      mobileNav.innerHTML = navLinks
        .map((item) => {
          const title = escapeHtml(item.menuName || item.title || "Link");
          const href = escapeHtml(resolveMenuHref(item));
          const target = item.target === "_blank" ? ' target="_blank" rel="noopener"' : "";
          const iconHtml = item.icon
            ? `<i class="${escapeHtml(item.icon)} mr-1.5 opacity-75"></i>`
            : "";
          const childrenHtml = Array.isArray(item.children)
            ? item.children
                .map((c) => {
                  const cTitle = escapeHtml(c.menuName || c.title || "Link");
                  const cHref = escapeHtml(resolveMenuHref(c));
                  const cTarget =
                    c.target === "_blank" ? ' target="_blank" rel="noopener"' : "";
                  return `<a href="${cHref}"${cTarget} class="mobile-nav-link pl-6 pr-3 py-2.5 rounded-lg text-xs text-slate-400 hover:text-cyan-300 hover:bg-white/5 block">${cTitle}</a>`;
                })
                .join("")
            : "";
          return `
            <div>
              <a href="${href}"${target} class="mobile-nav-link px-3 py-2.5 rounded-lg hover:bg-white/5 text-slate-200 block">${iconHtml}${title}</a>
              ${childrenHtml}
            </div>`;
        })
        .join("");

      bindMobileCloseLinks();
    } catch {
      // Keep clean default nav links if offline
    }
  }
  loadRoleNavigation();

  // =========================================================================
  // 5. RESILIENT SERVICES / PACKAGES FEED (FIXES FAILED TO FETCH)
  // =========================================================================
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
      const res = await ltSecureFetch(
        `${BASEURL}/posts?page=1&per_page=3`,
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const rows = json.data || json.responseData;
      if (!Array.isArray(rows) || rows.length === 0)
        throw new Error("Empty payload");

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

  // =========================================================================
  // 5B. TEAM DIRECTORY: FILTERING & DYNAMIC /render/cards HYDRATION
  // =========================================================================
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

    const endpoint = "https://www.lifetech.host/hubs/api/v1/v2/render/cards/ThemeLifeTech/Lfth-team.html";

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
        {
          url: member.linkedin,
          icon: "fa-brands fa-linkedin-in",
          label: "LinkedIn",
        },
        { url: member.twitter, icon: "fa-brands fa-x-twitter", label: "X" },
        {
          url: member.facebook,
          icon: "fa-brands fa-facebook-f",
          label: "Facebook",
        },
        {
          url: member.instagram,
          icon: "fa-brands fa-instagram",
          label: "Instagram",
        },
        {
          url: member.youtube,
          icon: "fa-brands fa-youtube",
          label: "YouTube",
        },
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
      if (endpoint && /^https?:\/\//i.test(endpoint)) {
        try {
          const basePath = cfg.siteHostAddress;
          return `${basePath}/storage/media${rawImg}?v=${Date.now()}`;
        } catch {
          return rawImg;
        }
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
    
    if (endpoint) {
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

  // =========================================================================
  // 5C. MARKETHUB CONTRIBUTORS (OPPOSING MARQUEE + DIRECTORY GRID)
  // =========================================================================
  function initContributorsSection() {
    const row1 = document.getElementById("lt-contributors-row-1");
    const row2 = document.getElementById("lt-contributors-row-2");
    const directoryGrid = document.getElementById("lt-contributors-grid");
    if (!row1 && !row2 && !directoryGrid) return;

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
        "Core Architect":
          "bg-amber-500/15 text-amber-300 border-amber-500/30",
        "Master Builder":
          "bg-purple-500/15 text-purple-300 border-purple-500/30",
        "Top Builder": "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
        Verified:
          "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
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
      const avatarHtml = c.avatar
        ? `<img src="${escapeHtml(resolveAvatarUrl(c.avatar, cfg.siteHostAddress))}" alt="${name}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" class="w-11 h-11 rounded-xl object-cover border border-cyan-400/30 shrink-0" />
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
      const builderIdParam = encodeURIComponent(c.lt_id);
      const builderUrl = `${siteHost}/ThemeLifetechFrameless/Lfth-builder?handle=${builderHandleParam}${builderIdParam ? `&id=${builderIdParam}` : ""}`;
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
      const totalBuildersEl = document.getElementById(
        "contributors-total-builders",
      );
      const totalProductsEl = document.getElementById(
        "contributors-total-products",
      );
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
            if (activeType === "solutions" && !(counts.solutions > 0))
              return false;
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
    const endpoint =
      rawEndpoint && !/^https?:\/\//i.test(rawEndpoint) && BASEURL
        ? `${BASEURL.replace(/\/$/, "")}${rawEndpoint.startsWith("/") ? rawEndpoint : `/${rawEndpoint}`}`
        : rawEndpoint;

    if (endpoint) {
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
  }
  initContributorsSection();

  // =========================================================================
  // 5D. BUILDER PROFILE PAGE & PRODUCT DETAILS PAGE
  // =========================================================================
  const buildApiUrl = (path) => {
    if (!path) return "";
    if (/^https?:\/\//i.test(path)) return path;
    if (!BASEURL) return path;
    return `${BASEURL.replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
  };
  
  function resolveAvatarUrl(avatarUrl, basePath = '/hubs') {
        if (!avatarUrl) return `${basePath}/storage/media/no_image.jgp`; // fallback if empty
    
        // Already a full URL (GitHub, Google, CDN, etc.) -> use directly
        if (/^(https?:)?\/\//i.test(avatarUrl)) {
            return avatarUrl;
        }
        // Relative local path (e.g. 'storage/media/avatar/pic.jpg') -> prepend basePath cleanly
        const cleanBase = basePath.replace(/\/+$/, '');
        const cleanPath = avatarUrl.replace(/^\/+/, '');
        return `${cleanBase}/${cleanPath}`;
    }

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

  async function initBuilderPage() {
    const pageEl = document.getElementById("lt-builder-page");
    if (!pageEl) return;

    const params = new URLSearchParams(window.location.search);
    const rawHandle = (params.get("handle") || params.get("builder") || "").trim();
    const builderId = (params.get("id") || "").trim();
    const endpointTpl = pageEl.dataset.builderEndpoint || "/products/users?userId={id}";

    let dataset = {};
    try {
      const dsEl = document.getElementById("lt-builder-dataset");
      if (dsEl?.textContent) dataset = JSON.parse(dsEl.textContent);
    } catch (_) {}

    let contributor = null;
    let projects = [];

    if (builderId) {
      try {
        const endpoint = buildApiUrl(`${BASEURL}/products/users?userId=${builderId}`);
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

    // Populate Builder Hero
    const displayName = contributor?.name || rawHandle.replace(/^@/, "") || "MarketHub Builder";
    const displayHandle = contributor?.handle || (rawHandle ? (rawHandle.startsWith("@") ? rawHandle : `@${rawHandle}`) : "@builder");
    const initials = displayName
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
    const username = contributor?.githubUsername?.trim().replace(/^@+/, '');
    if (nameEl) nameEl.textContent = displayName;
    if (handleEl) handleEl.textContent = displayHandle;
    if (bioEl) bioEl.textContent = contributor?.bio || "Independent LifeTech OCMS builder publishing modular packages on MarketHub.";
    if (ghLink && username)ghLink.href =`https://github.com/${encodeURIComponent(username)}`;
    if (tierBadge && contributor?.tier) tierBadge.textContent = contributor.tier;
    if (avatarFallback) avatarFallback.textContent = initials;
    if (avatarImg && contributor?.avatarUrl) {
      avatarImg.src = resolveAvatarUrl(contributor.avatarUrl, cfg.siteHostAddress);
      avatarImg.onload = () => {
        avatarImg.classList.remove("hidden");
        avatarFallback?.classList.add("hidden");
      };
    }

    const modCount = projects.filter((p) => String(p.productType || "").toLowerCase() === "module").length || Number(contributor?.modules || 0);
    const thmCount = projects.filter((p) => String(p.productType || "").toLowerCase() === "theme").length || Number(contributor?.themes || 0);
    const plgCount = projects.filter((p) => String(p.productType || "").toLowerCase() === "plugin").length || Number(contributor?.plugins || 0);
    const totalCount = projects.length || Number(contributor?.totalProducts || modCount + thmCount + plgCount);

    const setStat = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };
    setStat("builder-stat-total", totalCount);
    setStat("builder-stat-modules", modCount);
    setStat("builder-stat-themes", thmCount);
    setStat("builder-stat-plugins", plgCount);

    // Render Projects Grid with search & type filters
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
          const pDesc = escapeHtml(p.shortDescription || "LifeTech OCMS MarketHub package.");
          const pCore = escapeHtml(p.supportedCoreVersion || "2.8.1");
          const isPaid = String(p.paymentCategory || "").toLowerCase() === "paid";
          const priceLabel = isPaid && p.productPrice ? `₦${escapeHtml(p.productPrice)}` : "Free";
          const slug = String(p.slug || p.productSlug || p.productName || "")
            .trim()
            .toLowerCase()
            .replace(/\s+/g, "-");
          const pTypeParam = String(p.productType || "module").trim().toLowerCase();
          const productUrl = `${cfg.siteHostAddress}/product-details?${p.productType}=${p.productSlug}`;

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
          b.className = "builder-type-btn px-3 py-1.5 rounded-lg text-slate-400 hover:text-white transition cursor-pointer";
        });
        btn.className = "builder-type-btn px-3 py-1.5 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 transition cursor-pointer";
        renderProjects();
      });
    });
  }
  initBuilderPage();

  // =========================================================================
  // 6. API WORKBENCH (JAVASCRIPT + CURL ONLY — CSRF + BEARER AUTO-TOKEN)
  // =========================================================================
  const apiSpecs = {
    "oauth-token": {
      js: `const csrf = document.querySelector('meta[name="csrf-token"]').content;\n\nconst res = await fetch('${BASEURL}/oauth/token', {\n  method: 'POST',\n  credentials: 'same-origin',\n  headers: {\n    'Content-Type': 'application/json',\n    'X-CSRF-TOKEN': csrf\n  },\n  body: JSON.stringify({ grant_type: 'client_credentials' })\n});\nconst { access_token } = await res.json();`,
      curl: `curl -X POST "${BASEURL}/oauth/token" \\\n  -H "Content-Type: application/json" \\\n  -H "X-CSRF-TOKEN: YOUR_CSRF_TOKEN" \\\n  -d '{"grant_type":"client_credentials"}'`,
      response: `{\n  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",\n  "token_type": "Bearer",\n  "expires_in": 3600\n}`,
    },
    "get-posts": {
      js: `const csrf = document.querySelector('meta[name="csrf-token"]').content;\n\nfetch('${BASEURL}/posts?page=1&per_page=20', {\n  credentials: 'same-origin',\n  headers: {\n    'Authorization': 'Bearer ' + autoToken,\n    'X-CSRF-TOKEN': csrf,\n    'Accept': 'application/json'\n  }\n})\n.then(res => res.json())\n.then(data => console.log(data));`,
      curl: `curl -X GET "${BASEURL}/posts?page=1&per_page=20" \\\n  -H "Authorization: Bearer YOUR_AUTO_TOKEN" \\\n  -H "X-CSRF-TOKEN: YOUR_CSRF_TOKEN" \\\n  -H "Accept: application/json"`,
      response: `{\n  "data": [{ "id": 1, "title": "LifeTech OCMS v2.7.4", "status": "published" }],\n  "meta": { "current_page": 1, "per_page": 20, "total": 100 }\n}`,
    },
    "post-posts": {
      js: `const csrf = document.querySelector('meta[name="csrf-token"]').content;\n\nfetch('${BASEURL}/posts', {\n  method: 'POST',\n  credentials: 'same-origin',\n  headers: {\n    'Authorization': 'Bearer ' + autoToken,\n    'X-CSRF-TOKEN': csrf,\n    'Content-Type': 'application/json'\n  },\n  body: JSON.stringify({ title: 'New Module Release', status: 'published' })\n});`,
      curl: `curl -X POST "${BASEURL}/posts" \\\n  -H "Authorization: Bearer YOUR_AUTO_TOKEN" \\\n  -H "X-CSRF-TOKEN: YOUR_CSRF_TOKEN" \\\n  -H "Content-Type: application/json" \\\n  -d '{"title":"New Module Release","status":"published"}'`,
      response: `{\n  "data": { "id": 123, "title": "New Module Release", "status": "published" }\n}`,
    },
    "get-users": {
      js: `const csrf = document.querySelector('meta[name="csrf-token"]').content;\n\nfetch('${BASEURL}/users', {\n  credentials: 'same-origin',\n  headers: {\n    'Authorization': 'Bearer ' + autoToken,\n    'X-CSRF-TOKEN': csrf\n  }\n}).then(res => res.json());`,
      curl: `curl -X GET "${BASEURL}/users" \\\n  -H "Authorization: Bearer YOUR_AUTO_TOKEN" \\\n  -H "X-CSRF-TOKEN: YOUR_CSRF_TOKEN"`,
      response: `{\n  "data": [{ "id": 1, "name": "Ajayi Abolore", "role": "admin" }]\n}`,
    },
    "post-media": {
      js: `const csrf = document.querySelector('meta[name="csrf-token"]').content;\nconst formData = new FormData();\nformData.append('file', fileInput.files[0]);\n\nfetch('${BASEURL}/media/upload', {\n  method: 'POST',\n  credentials: 'same-origin',\n  headers: {\n    'Authorization': 'Bearer ' + autoToken,\n    'X-CSRF-TOKEN': csrf\n  },\n  body: formData\n});`,
      curl: `curl -X POST "${BASEURL}/media/upload" \\\n  -H "Authorization: Bearer YOUR_AUTO_TOKEN" \\\n  -H "X-CSRF-TOKEN: YOUR_CSRF_TOKEN" \\\n  -F "file=@package.lifetech"`,
      response: `{\n  "data": { "id": 456, "filename": "package.lifetech", "status": "uploaded" }\n}`,
    },
  };

  let currentEndpoint = "oauth-token";
  let currentLang = "js";
  const codeBlock = document.getElementById("api-code-block");
  const responseBlock = document.getElementById("api-response-block");

  function renderApiWorkbench() {
    if (!codeBlock || !responseBlock) return;
    codeBlock.textContent = apiSpecs[currentEndpoint][currentLang];
    responseBlock.textContent = apiSpecs[currentEndpoint].response;
  }
  renderApiWorkbench();

  document.querySelectorAll(".api-ep-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentEndpoint = btn.dataset.endpoint;
      document.querySelectorAll(".api-ep-btn").forEach((b) => {
        b.className =
          "api-ep-btn shrink-0 text-left px-3.5 py-3 rounded-xl border border-transparent hover:bg-white/5 text-slate-300 font-mono text-xs flex items-center justify-between gap-3";
      });
      btn.className =
        "api-ep-btn shrink-0 text-left px-3.5 py-3 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-white font-mono text-xs flex items-center justify-between gap-3";
      renderApiWorkbench();
    });
  });

  document.querySelectorAll(".api-lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!apiSpecs[currentEndpoint][btn.dataset.lang]) return;
      currentLang = btn.dataset.lang;
      document.querySelectorAll(".api-lang-btn").forEach((b) => {
        b.className =
          "api-lang-btn px-3 py-1.5 rounded-md text-slate-400 hover:text-white";
      });
      btn.className =
        "api-lang-btn px-3 py-1.5 rounded-md bg-white/10 text-white";
      renderApiWorkbench();
    });
  });

  document
    .getElementById("copy-api-code")
    ?.addEventListener("click", function () {
      navigator.clipboard?.writeText(codeBlock?.textContent || "");
      this.innerHTML = `<i class="fa-solid fa-check text-emerald-400 mr-1.5"></i>Copied`;
      setTimeout(
        () =>
          (this.innerHTML = `<i class="fa-regular fa-copy mr-1.5"></i>Copy Request`),
        1500,
      );
    });

  // Interactive "Run Request" Pulse in API Workbench
  const runApiBtn = document.getElementById("run-api-code");
  const apiStatusBadge = document.getElementById("api-status-badge");
  runApiBtn?.addEventListener("click", () => {
    if (!responseBlock || !apiStatusBadge) return;
    const fullText = apiSpecs[currentEndpoint].response;
    apiStatusBadge.className = "text-amber-300";
    apiStatusBadge.innerHTML = `<i class="fa-solid fa-spinner animate-spin mr-1"></i>Sending CSRF + Bearer...`;
    runApiBtn.disabled = true;

    const startTime = performance.now();
    setTimeout(() => {
      const elapsed = Math.max(18, Math.round(performance.now() - startTime - 160));
      apiStatusBadge.className = "text-emerald-400";
      apiStatusBadge.textContent = `200 OK • ${elapsed}ms • CSRF + Bearer Verified`;
      runApiBtn.disabled = false;

      if (prefersReducedMotion) {
        responseBlock.textContent = fullText;
        return;
      }
      let idx = 0;
      responseBlock.textContent = "";
      const step = Math.max(4, Math.ceil(fullText.length / 18));
      const typeTimer = setInterval(() => {
        idx += step;
        responseBlock.textContent = fullText.slice(0, idx);
        if (idx >= fullText.length) clearInterval(typeTimer);
      }, 16);
    }, 220);
  });

  // =========================================================================
  // 7. WORKSTATION TABS, CLI TYPING, MOBILE DRAWER & GSAP ENTRANCES
  // =========================================================================
  const stageCliCommands = {
    packages: "lt package:list --type=all --verified",
    security: "lt auth:verify --csrf --bearer-auto",
    lili: "lt lili:scaffold MdOrders --status=pending",
  };
  let cliTimer = null;
  function typeStageCli(cmd) {
    const cliEl = document.getElementById("stage-cli-line");
    if (!cliEl) return;
    if (cliTimer) clearInterval(cliTimer);
    if (prefersReducedMotion) {
      cliEl.textContent = cmd;
      return;
    }
    let i = 0;
    cliEl.textContent = "";
    cliTimer = setInterval(() => {
      i++;
      cliEl.textContent = cmd.slice(0, i);
      if (i >= cmd.length) clearInterval(cliTimer);
    }, 22);
  }

  document.querySelectorAll(".stage-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.stageTab;
      document.querySelectorAll(".stage-tab").forEach((t) => {
        t.className =
          "stage-tab px-2.5 py-1 rounded-md text-slate-400 hover:text-white transition";
      });
      tab.className =
        "stage-tab px-2.5 py-1 rounded-md bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 transition";

      document
        .querySelectorAll(".stage-panel")
        .forEach((p) => p.classList.add("hidden"));
      const active = document.getElementById(`stage-${target}`);
      if (active) {
        active.classList.remove("hidden");
        if (window.gsap && !prefersReducedMotion) {
          gsap.fromTo(
            active,
            { opacity: 0, y: 8 },
            { opacity: 1, y: 0, duration: 0.25 },
          );
        }
      }
      if (stageCliCommands[target]) {
        typeStageCli(stageCliCommands[target]);
      }
    });
  });

  const drawer = document.getElementById("mobile-drawer");
  const backdrop = document.getElementById("mobile-backdrop");
  const panel = document.getElementById("mobile-panel");

  function openDrawer() {
    if (!drawer) return;
    drawer.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => {
      backdrop?.classList.remove("opacity-0");
      backdrop?.classList.add("opacity-100");
      panel?.classList.remove("translate-x-full");
      panel?.classList.add("translate-x-0");
    });
  }
  function closeDrawer() {
    if (!drawer) return;
    document.body.style.overflow = "";
    backdrop?.classList.remove("opacity-100");
    backdrop?.classList.add("opacity-0");
    panel?.classList.remove("translate-x-0");
    panel?.classList.add("translate-x-full");
    setTimeout(() => drawer.classList.add("hidden"), 250);
  }
  function bindMobileCloseLinks() {
    document
      .querySelectorAll(".mobile-nav-link")
      .forEach((l) => l.addEventListener("click", closeDrawer));
  }

  document
    .getElementById("mobile-menu-btn")
    ?.addEventListener("click", openDrawer);
  document
    .getElementById("mobile-close-btn")
    ?.addEventListener("click", closeDrawer);
  backdrop?.addEventListener("click", closeDrawer);
  bindMobileCloseLinks();

  function attachSpotlightListeners() {
    document.querySelectorAll(".spotlight-card").forEach((card) => {
      if (card.dataset.spotlightBound) return;
      card.dataset.spotlightBound = "true";
      card.addEventListener("pointermove", (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mouse-x", `${e.clientX - rect.left}px`);
        card.style.setProperty("--mouse-y", `${e.clientY - rect.top}px`);
      });
    });
  }
  attachSpotlightListeners();

  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      navigator.clipboard?.writeText(btn.dataset.copy || "");
      btn.innerHTML = `<i class="fa-solid fa-check text-emerald-400"></i>`;
      setTimeout(
        () => (btn.innerHTML = `<i class="fa-regular fa-copy"></i>`),
        1500,
      );
    });
  });

  if (!prefersReducedMotion) {
    if (window.gsap) {
      gsap.registerPlugin(ScrollTrigger);
      if (document.querySelector(".hero-anim")) {
        gsap.from(".hero-anim", {
          y: 22,
          opacity: 0,
          duration: 0.65,
          stagger: 0.09,
          ease: "power3.out",
          clearProps: "transform,opacity",
        });
      }

      const revealTargets = Array.from(
        document.querySelectorAll(".bento-card, .reveal-block"),
      ).filter((el) => el.getBoundingClientRect().top > window.innerHeight * 0.92);

      if (revealTargets.length) {
        gsap.set(revealTargets, { opacity: 0, y: 18 });
        ScrollTrigger.batch(revealTargets, {
          start: "top 88%",
          onEnter: (batch) =>
            gsap.to(batch, {
              y: 0,
              opacity: 1,
              duration: 0.55,
              stagger: 0.08,
              ease: "power2.out",
              clearProps: "transform,opacity",
            }),
          once: true,
        });
      }
    } else {
      // Pure CSS staggered fallback if GSAP CDN is unavailable
      document.querySelectorAll(".hero-anim").forEach((el, idx) => {
        el.style.animationDelay = `${idx * 90}ms`;
        el.classList.add("lt-hero-css-anim");
      });
    }

    // Subtle 3D perspective tilt on Hero Workstation card
    const stageCard = document.getElementById("lt-react-hub-stage");
    if (stageCard && window.matchMedia("(hover: hover)").matches) {
      stageCard.style.transition = "transform 0.2s ease-out";
      stageCard.addEventListener("pointermove", (e) => {
        const rect = stageCard.getBoundingClientRect();
        const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -4;
        const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 4;
        stageCard.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      });
      stageCard.addEventListener("pointerleave", () => {
        stageCard.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg)";
      });
    }

    // Magnetic CTA Buttons
    if (window.matchMedia("(hover: hover)").matches) {
      document.querySelectorAll(".magnetic-btn").forEach((btn) => {
        btn.addEventListener("pointermove", (e) => {
          const rect = btn.getBoundingClientRect();
          const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 8;
          const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 6;
          btn.style.transform = `translate(${dx}px, ${dy}px)`;
        });
        btn.addEventListener("pointerleave", () => {
          btn.style.transform = "";
        });
      });
    }
  }

  // Animated Stat Counters on Scroll
  const counterEls = document.querySelectorAll("[data-count-to]");
  if (counterEls.length) {
    const animateCounter = (el) => {
      if (el.dataset.counted) return;
      el.dataset.counted = "true";
      const target = Number(el.dataset.countTo || 0);
      const suffix = el.dataset.countSuffix || "";
      if (prefersReducedMotion || !target) {
        el.textContent = `${target}${suffix}`;
        return;
      }
      const duration = 900;
      const start = performance.now();
      const tickCount = (now) => {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = `${Math.round(target * eased)}${suffix}`;
        if (progress < 1) requestAnimationFrame(tickCount);
      };
      requestAnimationFrame(tickCount);
    };
    const countObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            countObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.35 },
    );
    counterEls.forEach((el) => countObserver.observe(el));
  }

  // Scroll Progress Bar & Active Section Indicator
  const progressBar = document.getElementById("lt-scroll-progress");
  const updateScrollProgress = () => {
    if (!progressBar) return;
    const scrollTop =
      window.scrollY ||
      document.documentElement.scrollTop ||
      document.body.scrollTop ||
      0;
    const docHeight =
      Math.max(
        document.documentElement.scrollHeight,
        document.body.scrollHeight,
      ) - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
    progressBar.style.width = `${pct}%`;
  };
  window.addEventListener("scroll", updateScrollProgress, { passive: true });
  window.addEventListener("resize", updateScrollProgress, { passive: true });
  updateScrollProgress();

  const trackedSections = document.querySelectorAll("main section[id]");
  if (trackedSections.length) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute("id");
          document
            .querySelectorAll('#desktop-nav-menu a[href*="#"]')
            .forEach((link) => {
              const matches = link.getAttribute("href")?.endsWith(`#${id}`);
              link.classList.toggle("text-cyan-300", Boolean(matches));
            });
        });
      },
      { rootMargin: "-35% 0px -55% 0px" },
    );
    trackedSections.forEach((sec) => sectionObserver.observe(sec));
  }

  // =========================================================================
  // 8. AUTH VIEWS: CSRF SYNC, TOKEN CLEANUP, PASSWORD TOGGLE & VALIDATION
  // =========================================================================
  if (window.location.pathname.endsWith("/logout")) {
    TokenManager.clearToken();
  }
  document.querySelectorAll('a[href$="/logout"]').forEach((link) => {
    link.addEventListener("click", () => TokenManager.clearToken());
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
      const originalBtnHtml = submitBtn ? submitBtn.innerHTML : "";

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<i class="fa-solid fa-spinner animate-spin mr-2"></i>Signing in...`;
      }

      try {
        const res = await fetch(`${BASEURL}/users/login`, {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            ...(CSRF_TOKEN ? { "X-CSRF-TOKEN": CSRF_TOKEN } : {}),
          },
          body: JSON.stringify({
            _csrf_token:
              CSRF_TOKEN ||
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

          const tokenName =
            cfg.tokenName ||
            (typeof ltTokenName !== "undefined" ? ltTokenName : "");
          if (tokenName && responseData?.[tokenName]) {
            localStorage.setItem(tokenName, responseData[tokenName]);
          }

          if (rememberMe && username) {
            localStorage.setItem("lifetechRememberedUsername", username);
          } else {
            localStorage.removeItem("lifetechRememberedUsername");
          }
          localStorage.removeItem("siteInfo");

          const siteHost = (cfg.siteHostAddress || "").replace(/\/$/, "");
          setTimeout(() => {
            window.location.href = `${siteHost}/Dashboard`;
          }, 1000);
        } else {
          showAuthAlert(
            loginAlert,
            `Login failed: ${responseResult || "Invalid credentials"}`,
            "error",
          );
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnHtml;
          }
        }
      } catch (err) {
        showAuthAlert(
          loginAlert,
          `Login error: ${err?.message || "Something went wrong"}`,
          "error",
        );
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnHtml;
        }
      }
    });
  }

  // Forgot Password CSRF sync
  const forgotForm = document.getElementById("lt-forgot-form");
  forgotForm?.addEventListener("submit", () => {
    const csrfInput = forgotForm.querySelector(
      'input[name="_csrf_token"], input[name="csrf_token"]',
    );
    if (csrfInput && CSRF_TOKEN && !csrfInput.value) {
      csrfInput.value = CSRF_TOKEN;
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
      showAuthAlert(
        regAlert,
        "Username must be at least 6 characters.",
        "warning",
      );
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) {
      showAuthAlert(regAlert, "Email address is required.", "warning");
      return;
    }
    if (!emailRegex.test(email)) {
      showAuthAlert(
        regAlert,
        "Please enter a valid email address.",
        "warning",
      );
      return;
    }

    if (!password) {
      showAuthAlert(regAlert, "Password is required.", "warning");
      return;
    }
    if (password.length < 6) {
      showAuthAlert(
        regAlert,
        "Password must be at least 6 characters.",
        "warning",
      );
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
      showAuthAlert(
        regAlert,
        "Avatar URL must start with http:// or https://.",
        "warning",
      );
      return;
    }

    formData._csrf_token = CSRF_TOKEN || formData._csrf_token || "";
    formData.username = username;
    formData.email = email;
    formData.github_username = String(formData.github_username || "")
      .trim()
      .replace(/^@+/, "");
    formData.avatar_url = avatarUrl;
    formData.bio = String(formData.bio || "").trim();
    formData.formName = "UserRegForm";

    const submitBtn = regForm.querySelector('button[type="submit"]');
    const originalBtnHtml = submitBtn ? submitBtn.innerHTML : "";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<i class="fa-solid fa-spinner animate-spin mr-2"></i><span class="animate-pulse">Processing...</span>`;
    }

    try {
      const res = await fetch(`${BASEURL}/users`, {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...(CSRF_TOKEN ? { "X-CSRF-TOKEN": CSRF_TOKEN } : {}),
        },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      const { responseCategory, responseResult } = data || {};

      if (String(responseCategory) === "200") {
        showAuthAlert(regAlert, "Registration Successful.", "success");
        const siteHost = (cfg.siteHostAddress || "").replace(/\/$/, "");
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
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnHtml || "Register Developer Account";
      }
    }
  });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initThemeLifeTech);
  } else {
    initThemeLifeTech();
  }
})();
