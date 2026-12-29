(function () {
  const theme = (window.LT_THEME = window.LT_THEME || {});
  theme.modules = theme.modules || {};

  theme.modules.apiWorkbench = function () {
    const codeBlock = document.getElementById("api-code-block");
    const responseBlock = document.getElementById("api-response-block");
    if (!codeBlock || !responseBlock) return;

    const baseUrl = theme.config?.baseUrl || "";
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const apiSpecs = {
      "oauth-token": {
        js: `const csrf = document.querySelector('meta[name="csrf-token"]').content;\n\nconst res = await fetch('${baseUrl}/oauth/token', {\n  method: 'POST',\n  credentials: 'same-origin',\n  headers: {\n    'Content-Type': 'application/json',\n    'X-CSRF-TOKEN': csrf\n  },\n  body: JSON.stringify({ grant_type: 'client_credentials' })\n});\nconst { access_token } = await res.json();`,
        curl: `curl -X POST "${baseUrl}/oauth/token" \\\n  -H "Content-Type: application/json" \\\n  -H "X-CSRF-TOKEN: YOUR_CSRF_TOKEN" \\\n  -d '{"grant_type":"client_credentials"}'`,
        response: `{\n  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",\n  "token_type": "Bearer",\n  "expires_in": 3600\n}`,
      },
      "get-posts": {
        js: `const csrf = document.querySelector('meta[name="csrf-token"]').content;\n\nfetch('${baseUrl}/posts?page=1&per_page=20', {\n  credentials: 'same-origin',\n  headers: {\n    'Authorization': 'Bearer ' + autoToken,\n    'X-CSRF-TOKEN': csrf,\n    'Accept': 'application/json'\n  }\n})\n.then(res => res.json())\n.then(data => console.log(data));`,
        curl: `curl -X GET "${baseUrl}/posts?page=1&per_page=20" \\\n  -H "Authorization: Bearer YOUR_AUTO_TOKEN" \\\n  -H "X-CSRF-TOKEN: YOUR_CSRF_TOKEN" \\\n  -H "Accept: application/json"`,
        response: `{\n  "data": [{ "id": 1, "title": "LifeTech OCMS v2.8+", "status": "published" }],\n  "meta": { "current_page": 1, "per_page": 20, "total": 100 }\n}`,
      },
      "post-posts": {
        js: `const csrf = document.querySelector('meta[name="csrf-token"]').content;\n\nfetch('${baseUrl}/posts', {\n  method: 'POST',\n  credentials: 'same-origin',\n  headers: {\n    'Authorization': 'Bearer ' + autoToken,\n    'X-CSRF-TOKEN': csrf,\n    'Content-Type': 'application/json'\n  },\n  body: JSON.stringify({ title: 'New Module Release', status: 'published' })\n});`,
        curl: `curl -X POST "${baseUrl}/posts" \\\n  -H "Authorization: Bearer YOUR_AUTO_TOKEN" \\\n  -H "X-CSRF-TOKEN: YOUR_CSRF_TOKEN" \\\n  -H "Content-Type: application/json" \\\n  -d '{"title":"New Module Release","status":"published"}'`,
        response: `{\n  "data": { "id": 123, "title": "New Module Release", "status": "published" }\n}`,
      },
      "get-users": {
        js: `const csrf = document.querySelector('meta[name="csrf-token"]').content;\n\nfetch('${baseUrl}/users', {\n  credentials: 'same-origin',\n  headers: {\n    'Authorization': 'Bearer ' + autoToken,\n    'X-CSRF-TOKEN': csrf\n  }\n}).then(res => res.json());`,
        curl: `curl -X GET "${baseUrl}/users" \\\n  -H "Authorization: Bearer YOUR_AUTO_TOKEN" \\\n  -H "X-CSRF-TOKEN: YOUR_CSRF_TOKEN"`,
        response: `{\n  "data": [{ "id": 1, "name": "Ajayi Abolore", "role": "admin" }]\n}`,
      },
      "post-media": {
        js: `const csrf = document.querySelector('meta[name="csrf-token"]').content;\nconst formData = new FormData();\nformData.append('file', fileInput.files[0]);\n\nfetch('${baseUrl}/media/upload', {\n  method: 'POST',\n  credentials: 'same-origin',\n  headers: {\n    'Authorization': 'Bearer ' + autoToken,\n    'X-CSRF-TOKEN': csrf\n  },\n  body: formData\n});`,
        curl: `curl -X POST "${baseUrl}/media/upload" \\\n  -H "Authorization: Bearer YOUR_AUTO_TOKEN" \\\n  -H "X-CSRF-TOKEN: YOUR_CSRF_TOKEN" \\\n  -F "file=@package.lifetech"`,
        response: `{\n  "data": { "id": 456, "filename": "package.lifetech", "status": "uploaded" }\n}`,
      },
    };

    let currentEndpoint = "oauth-token";
    let currentLang = "js";

    function renderApiWorkbench() {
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
        navigator.clipboard?.writeText(codeBlock.textContent || "");
        this.innerHTML = `<i class="fa-solid fa-check text-emerald-400 mr-1.5"></i>Copied`;
        setTimeout(
          () =>
            (this.innerHTML = `<i class="fa-regular fa-copy mr-1.5"></i>Copy Request`),
          1500,
        );
      });

    const runApiBtn = document.getElementById("run-api-code");
    const apiStatusBadge = document.getElementById("api-status-badge");
    runApiBtn?.addEventListener("click", () => {
      if (!apiStatusBadge) return;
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
  };
})();
