(function () {
  const theme = (window.LT_THEME = window.LT_THEME || {});
  theme.modules = theme.modules || {};
  theme.ui = theme.ui || {};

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

  theme.ui.attachSpotlightListeners = attachSpotlightListeners;

  theme.modules.animations = function () {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    // 1. Hero typewriter loop
    (function initHeroTypewriter() {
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
    })();

    // 2. Subtle 3D wireframe background
    (function initSubtle3DBackground() {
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
          sy: height * 0.90 + (y + pointerY) * scale,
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

        const cols = Math.max(26, Math.ceil(width / 46));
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
              18;
            rowPts.push(project3D(x, waveY, z));
          }
          points.push(rowPts);
        }

        ctx.lineWidth = 1;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const p = points[r][c];
            const alpha = Math.max(0.08, 0.45 * (1 - r / rows));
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

            ctx.fillStyle = `rgba(34, 211, 238, ${Math.min(0.85, alpha * 2)})`;
            ctx.beginPath();
            ctx.arc(p.sx, p.sy, Math.max(1.2, p.scale * 2), 0, Math.PI * 2);
            ctx.fill();
          }
        }

        rafId = requestAnimationFrame(loop);
      }
      loop();
    })();

    // 3. Workstation stage tabs & CLI typing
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
            window.gsap.fromTo(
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

    // 4. Spotlight cards & copy buttons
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

    // 5. GSAP entrances, 3D tilt, and magnetic CTAs
    if (!prefersReducedMotion) {
      if (window.gsap) {
        if (window.ScrollTrigger) {
          window.gsap.registerPlugin(window.ScrollTrigger);
        }
        if (document.querySelector(".hero-anim")) {
          window.gsap.from(".hero-anim", {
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

        if (revealTargets.length && window.ScrollTrigger) {
          window.gsap.set(revealTargets, { opacity: 0, y: 18 });
          window.ScrollTrigger.batch(revealTargets, {
            start: "top 88%",
            onEnter: (batch) =>
              window.gsap.to(batch, {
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
        document.querySelectorAll(".hero-anim").forEach((el, idx) => {
          el.style.animationDelay = `${idx * 90}ms`;
          el.classList.add("lt-hero-css-anim");
        });
      }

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

    // 6. Animated stat counters on scroll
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

    // 7. Scroll progress bar & active section indicator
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
  };
})();
