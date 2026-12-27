# PlgLtThemeMode — Beginner-Friendly Developer Guide

`PlgLtThemeMode` is a shared LifeTech OCMS plugin that gives **any Theme (`Theme*`)** and **any Module (`Md*`)** a consistent **Dark / Light Mode** toggle using `localStorage`, `data-theme`, and CSS variables.

---

## 1. What the Plugin Does Automatically
When loaded in `<head>`, `theme-mode.js`:
1. Checks `localStorage.getItem("lt_theme_mode")` (`"dark"` or `"light"`).
2. If the visitor has never clicked a toggle yet, it checks `<meta name="lt-default-theme" content="dark|light">` (defaults to `"dark"`).
3. Sets **both** on `<html>` before the page paints (no white flash):
   - `data-theme="dark"` or `data-theme="light"`
   - `class="dark"` (when dark)
4. Automatically wires every button with `data-lt-theme-toggle` to switch modes and save the choice.

---

## 2. Quick Start for Theme Developers (3 Steps)

### Step 1: Load the plugin in `<head>` (`Components/Layout.html`)
```html
<meta name="lt-default-theme" content="dark" />
<link rel="stylesheet" href="<?= ltPluginPath() ?>/PlgLtThemeMode/Services/theme-tokens.css" />
<script src="<?= ltPluginPath() ?>/PlgLtThemeMode/Services/theme-mode.js"></script>
```

### Step 2: Add a toggle button (`Components/Nav-bar.html`)
```html
<button type="button" data-lt-theme-toggle aria-label="Toggle dark or light theme">
  <i class="fa-solid fa-sun lt-show-dark"></i>
  <i class="fa-solid fa-moon lt-show-light"></i>
</button>
```
Add these 3 CSS lines so only one icon shows at a time:
```css
[data-theme="dark"] .lt-show-light,
:root:not([data-theme="light"]) .lt-show-light { display: none !important; }
[data-theme="light"] .lt-show-dark { display: none !important; }
```

### Step 3: Style your layout & cards (Pick any option below)

#### Option A — Use built-in `--lt-*` tokens (Easiest)
`theme-tokens.css` provides `--lt-bg`, `--lt-surface`, `--lt-text`, `--lt-muted`, and `--lt-border`:
```css
body {
  background-color: var(--lt-bg);
  color: var(--lt-text);
}
.my-card {
  background-color: var(--lt-surface);
  border: 1px solid var(--lt-border);
}
```
Or directly in Tailwind:
```html
<div class="bg-[var(--lt-surface)] text-[var(--lt-text)] border border-[var(--lt-border)] p-6 rounded-2xl">
  ...
</div>
```

#### Option B — Use `[data-theme]` rules with your own colors
If you prefer normal Tailwind or custom CSS classes (`bg-white`, `text-white`, `bg-purple-900`, etc.):
```css
[data-theme="light"] .my-card { background: #ffffff; color: #0f172a; }
[data-theme="dark"]  .my-card { background: #0d1322; color: #f1f5f9; }
```

#### Option C — Define your own custom CSS variables
```css
:root { --brand-card: #faf5ff; --brand-text: #3b0764; }
[data-theme="dark"] { --brand-card: #1e1035; --brand-text: #ede9fe; }
```
```html
<div class="bg-[var(--brand-card)] text-[var(--brand-text)] p-6 rounded-2xl">...</div>
```

---

## 3. Guide for Module (`Md*`) Developers
Modules render inside whatever Theme is active (`dddm::loadDynamicContent()`):
- **Neutral panels/text**: Use `var(--lt-surface)` / `var(--lt-text)` or `[data-theme]` rules so your module adapts to both dark and light themes.
- **Fixed-color cards/buttons**: Always set **both** background and text together (e.g. `bg-emerald-600 text-white` or `bg-white text-gray-900`). Never write dark text (`text-gray-800`) without a background, or it will disappear in dark themes.

---

## 4. What Works vs. What Does NOT Work

### ✅ What Works Out of the Box
- Instant Dark/Light switching persisted in `localStorage` (`lt_theme_mode`).
- Zero flash of wrong theme on page reload (`theme-mode.js` runs in `<head>`).
- Multiple toggle buttons on the same page (e.g., desktop navbar + mobile drawer + dashboard) stay in sync.
- Works with plain CSS, Bootstrap, Tailwind CSS, and custom variables (`--lt-*`).

### ❌ What Does NOT Work Automatically (Common Pitfalls)
1. **Hardcoded colors do NOT flip on their own**:
   - Writing `class="bg-purple-900 text-white"` without `--lt-*` or `[data-theme]` rules will stay purple in both light and dark modes.
2. **Do NOT rely on Tailwind v4 CDN `@custom-variant dark` alone**:
   - `PlgMyTailwind/Services/tailwind_4_cdn.js` may ignore `@custom-variant dark (&:where(.dark, .dark *));` at runtime, leaving `dark:...` utilities inactive. Always back up critical surfaces/text with `--lt-*` tokens or `[data-theme="light"]` / `[data-theme="dark"]` CSS rules.
3. **Do NOT use Tailwind `hidden dark:inline` on FontAwesome `<i>` icons**:
   - FontAwesome's `.fa-solid` sets `display: inline-block` and can show **both** icons at once. Use `.lt-show-dark` and `.lt-show-light` instead.
4. **Do NOT forget `background` when setting `text-gray-900` in a module**:
   - On a dark theme (`#070B14`), `text-gray-900` without `bg-white` becomes unreadable.

---

## 5. JavaScript API Reference
```js
window.LT_THEME.get();        // Returns "dark" or "light"
window.LT_THEME.set("light"); // Switches to light mode and saves to localStorage
window.LT_THEME.toggle();     // Toggles between dark and light

// Optional: react to theme changes (e.g. redraw a chart or canvas)
window.addEventListener("lt:themechange", (e) => {
  console.log("Active mode:", e.detail.mode);
});
```
