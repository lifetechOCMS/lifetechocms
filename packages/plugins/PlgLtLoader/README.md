# PlgLtLoader — LifeTech Blueprint Logo Loader

Zero-dependency SVG logo loader plugin featuring the **Blueprint Stroke-Draw** animation (`1.2x` / `2.17s`), full **Dark/Light mode** support (`PlgLtThemeMode` compatible), reference-counted page overlays, inline/modal sizing, and **button-scale** spinners.

## 1. Include in Any Theme (`Layout.html`)

```html
<link rel="stylesheet" href="<?= ltPluginPath() ?>/PlgLtLoader/Services/lt-loader.css" />
<script src="<?= ltPluginPath() ?>/PlgLtLoader/Services/lt-loader.js"></script>
```

## 2. Declarative HTML Auto-Hydration

Place `data-lt-loader` on any container and `lt-loader.js` will inject the animated SVG automatically on page load:

```html
<!-- Page / Card loader (104px, default) -->
<div data-lt-loader="lg" data-lt-text="Loading workspace..."></div>

<!-- Modal / Section loader (56px) -->
<div data-lt-loader="md" data-lt-text="Fetching releases..."></div>

<!-- Inline small loader (28px) -->
<span data-lt-loader="sm"></span>

<!-- Button-scale spinner (20px, inherits button text color) -->
<span data-lt-loader="btn"></span>
```

## 3. JavaScript API (`window.LtLoader`)

```javascript
// Full-page overlay (reference-counted for concurrent fetches)
LtLoader.open('Packaging release...');
LtLoader.close();

// One-line button loading state (preserves & restores original label + disabled state)
LtLoader.button('#saveBtn', true, 'Saving...');
LtLoader.button('#saveBtn', false);

// Mount dynamically into any container or DOM element
LtLoader.mount('#releaseGrid', { size: 'md', text: 'Loading releases...' });

// Get raw animated SVG HTML string
const html = LtLoader.svg('btn');

// Hydrate dynamically injected [data-lt-loader] nodes
LtLoader.hydrate(containerEl);

// Explicitly route legacy fx_lifetech_button_loader_open / _close calls to LtLoader
LtLoader.bindLegacy();
```
