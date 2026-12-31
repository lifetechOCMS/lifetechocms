(function () {
  const theme = (window.LT_THEME = window.LT_THEME || {});
  theme.modules = theme.modules || {};

  theme.modules.navigation = function () {
    const cfg = theme.config || {};
    const escapeHtml = theme.escapeHtml || ((s) => String(s ?? ""));
    const { ltSecureFetch } = theme.api || {};

    const drawer = document.getElementById("mobile-drawer");
    const backdrop = document.getElementById("mobile-backdrop");
    const panel = document.getElementById("mobile-panel");
    const mobileMenuBtn = document.getElementById("mobile-menu-btn");
    let drawerCloseTimer = null;

    function openDrawer() {
      if (!drawer) return;
      if (drawerCloseTimer) {
        clearTimeout(drawerCloseTimer);
        drawerCloseTimer = null;
      }
      drawer.classList.remove("hidden");
      mobileMenuBtn?.setAttribute("aria-expanded", "true");
      document.body.style.overflow = "hidden";
      requestAnimationFrame(() => {
        backdrop?.classList.remove("opacity-0");
        backdrop?.classList.add("opacity-100");
        panel?.classList.remove("translate-x-full");
        panel?.classList.add("translate-x-0");
      });
    }

    function closeDrawer() {
      if (!drawer || drawer.classList.contains("hidden")) return;
      document.body.style.overflow = "";
      mobileMenuBtn?.setAttribute("aria-expanded", "false");
      backdrop?.classList.remove("opacity-100");
      backdrop?.classList.add("opacity-0");
      panel?.classList.remove("translate-x-0");
      panel?.classList.add("translate-x-full");
      if (drawerCloseTimer) clearTimeout(drawerCloseTimer);
      drawerCloseTimer = setTimeout(() => {
        drawer.classList.add("hidden");
        drawerCloseTimer = null;
      }, 250);
    }

    function bindMobileCloseLinks() {
      document
        .querySelectorAll(".mobile-nav-link")
        .forEach((l) => l.addEventListener("click", closeDrawer));
    }

    mobileMenuBtn?.addEventListener("click", openDrawer);
    document
      .getElementById("mobile-close-btn")
      ?.addEventListener("click", closeDrawer);
    backdrop?.addEventListener("click", closeDrawer);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeDrawer();
    });
    bindMobileCloseLinks();

    // Hydrate mobile bottom tab bar URLs and highlight active route
    (function syncMobileAppTabBar() {
      const tabbar = document.getElementById("lt-mobile-tabbar");
      if (!tabbar) return;

      const siteUrl = (cfg.siteHostAddress || "").replace(/\/+$/, "");

      tabbar.querySelectorAll(".lt-mob-tab").forEach((tab) => {
        const tabRoute = tab.dataset.route || "/";
        tab.href = /^https?:\/\//i.test(tabRoute)
          ? tabRoute
          : `${siteUrl}${tabRoute.startsWith("/") ? tabRoute : `/${tabRoute}`}`;
      });

      let basePath = "";
      try {
        basePath = new URL(
          siteUrl || window.location.origin,
          window.location.origin,
        ).pathname
          .replace(/\/+$/, "")
          .toLowerCase();
      } catch {
        basePath = "";
      }

      const rawPath = window.location.pathname.toLowerCase().replace(/\/+$/, "");
      let route =
        basePath && rawPath.startsWith(basePath)
          ? rawPath.slice(basePath.length)
          : rawPath;
      if (!route) route = "/";
      let activeKey = "";
      if (route.startsWith("/community")) {
        activeKey = "products";
      } else if (route.startsWith("/docs")) {
        activeKey = "docs";
      } else if (route.startsWith("/download")) {
        activeKey = "releases";
      } else if (
        route.includes("user-dashboard") ||
        route.startsWith("/sign-in") ||
        route.startsWith("/sign-up") ||
        route.startsWith("/forgot-password")
      ) {
        activeKey = "profile";
      } else if (route === "/") {
        activeKey = "home";
      }

      tabbar.querySelectorAll(".lt-mob-tab").forEach((tab) => {
        const isActive = tab.dataset.tabKey === activeKey;
        tab.classList.toggle("is-active", isActive);
        if (isActive) {
          tab.setAttribute("aria-current", "page");
        } else {
          tab.removeAttribute("aria-current");
        }
      });
    })();

    function resolveMenuHref(item) {
      const raw = (item.routePath ?? "").trim();
      if (!raw) return "/";
      if (
        raw === "#" ||
        raw.startsWith("#") ||
        raw.startsWith("http://") ||
        raw.startsWith("https://")
      ) {
        return raw;
      }
      return item.isExternal ? raw : `${cfg.siteHostAddress}${raw}`;
    }

    async function loadRoleNavigation() {
      const desktopNav = document.getElementById("desktop-nav-menu");
      const mobileNav = document.getElementById("mobile-nav-menu");
      if (!desktopNav || !mobileNav || !ltSecureFetch || !cfg.baseUrl) return;

      try {
        const response = await ltSecureFetch(`${cfg.baseUrl}/menus/is-navigation`);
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
            const hasChildren = Array.isArray(item.children) && item.children.length > 0;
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
            const hasChildren = Array.isArray(item.children) && item.children.length > 0;
            if (!hasChildren) {
              return `
                <div>
                  <a href="${href}"${target} class="mobile-nav-link px-3 py-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5 text-slate-700 dark:text-slate-200 block">${iconHtml}${title}</a>
                </div>`;
            }
            const childrenHtml = item.children
              .map((c) => {
                const cTitle = escapeHtml(c.menuName || c.title || "Link");
                const cHref = escapeHtml(resolveMenuHref(c));
                const cTarget =
                  c.target === "_blank" ? ' target="_blank" rel="noopener"' : "";
                return `<a href="${cHref}"${cTarget} class="mobile-nav-link pl-4 pr-3 py-2 rounded-lg text-xs text-slate-600 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-300 hover:bg-slate-100 dark:hover:bg-white/5 block">${cTitle}</a>`;
              })
              .join("");
            return `
              <div class="mobile-submenu-group">
                <button type="button" aria-expanded="false" class="mobile-submenu-toggle w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5 text-slate-700 dark:text-slate-200 text-left cursor-pointer">
                  <span>${iconHtml}${title}</span>
                  <i class="fa-solid fa-chevron-down text-[10px] opacity-70 transition-transform duration-200 mobile-submenu-chevron"></i>
                </button>
                <div class="mobile-submenu-list hidden pl-2 mt-1 space-y-1 border-l border-slate-200 dark:border-white/10 ml-3">
                  ${childrenHtml}
                </div>
              </div>`;
          })
          .join("");

        mobileNav.querySelectorAll(".mobile-submenu-toggle").forEach((toggle) => {
          toggle.addEventListener("click", () => {
            const group = toggle.closest(".mobile-submenu-group");
            const list = group?.querySelector(".mobile-submenu-list");
            const chevron = toggle.querySelector(".mobile-submenu-chevron");
            if (!list) return;
            const isOpen = !list.classList.contains("hidden");
            list.classList.toggle("hidden", isOpen);
            toggle.setAttribute("aria-expanded", String(!isOpen));
            chevron?.classList.toggle("rotate-180", !isOpen);
          });
        });

        bindMobileCloseLinks();
      } catch {
        // Keep clean default nav links if offline
      }
    }

    loadRoleNavigation();
  };
})();
