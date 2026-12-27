# PlgMonacoEditor

100% offline local asset bundle for **Monaco Editor** and **Emmet** inside LifeTechOCMS (`MdMonacoEditor`).

## Bundled Versions
- `monaco-editor`: `0.52.2` (production `min/vs`, non-English `nls.messages.*.js` locale files removed to keep package compact)
- `emmet-monaco-es`: `5.7.0` (`dist/emmet-monaco.min.js`)

## Asset Layout
```text
PlgMonacoEditor/
└── Services/
    ├── emmet-monaco.min.js
    └── vs/
        ├── loader.js
        ├── base/worker/workerMain.js
        ├── basic-languages/   (17 web/CMS/server grammars kept; 64 unused removed)
        ├── editor/
        │   ├── editor.main.js
        │   └── editor.main.css
        └── language/          (typescript, html, css, json workers)
```

### Kept `basic-languages/` Grammars
`css`, `dockerfile`, `html`, `ini`, `javascript`, `less`, `markdown`, `mysql`, `pgsql`, `php`, `powershell`, `scss`, `shell`, `sql`, `typescript`, `xml`, `yaml`.

## How `MdMonacoEditor` Uses This Plugin
`packages/modules/MdMonacoEditor/Views/Editor.html` loads all editor assets strictly from `PlgMonacoEditor` via `ltPluginPath()` (no external CDN):

```js
const PLG_MONACO_BASE = '<?= rtrim(ltPluginPath(), "/") ?>/PlgMonacoEditor/Services';
const MONACO_VS_BASE = `${PLG_MONACO_BASE}/vs`;
const EMMET_SCRIPT_URL = `${PLG_MONACO_BASE}/emmet-monaco.min.js`;
```

- **Emmet**: `PlgMonacoEditor/Services/emmet-monaco.min.js`
- **Monaco Core**: `PlgMonacoEditor/Services/vs/loader.js` → `vs/editor/editor.main` (JS + CSS + language grammars)
- **Web Workers**: `PlgMonacoEditor/Services/vs/base/worker/workerMain.js` via `window.MonacoEnvironment.getWorkerUrl` (using a `Blob` worker with the resolved local `baseUrl` so JS/TS/HTML/CSS/JSON IntelliSense works offline on localhost and custom base paths)
