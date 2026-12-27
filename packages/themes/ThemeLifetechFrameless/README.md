# ThemeLifetechFrameless

A modern, frameless **Developer Hub & MarketHub** theme for **LifeTech OCMS**, built with Dark & Light mode support, responsive `container` layouts, and modular views.

## Key Features
- **Frameless Hub Architecture**: Clean full-bleed layout with sticky navigation, mobile thumb dock, and responsive `container` sections.
- **Dark & Light Mode (`PlgLtThemeMode`)**: No-FOUC theme switching with `localStorage` persistence (`lt_theme_mode`), `--lt-*` CSS tokens, and `[data-theme]` styling.
- **MarketHub Contributors & Builder Profiles**: Live contributor showcase, searchable directory (`/contributors`), and public two-sided Builder Profile pages (`Lfth-builder`) linking directly to MarketHub product details.
- **Developer Workbench & Auth Views**: Interactive API workbench (`Lfth-api-doc`), community forum, team/about views, and styled `Login`, `Register`, and `ForgotPassword` pages.
- **Offline-Ready Animations**: Smooth entrance and scroll reveals powered by `PlgMyGsap` (`GSAP 3.12.7` + `ScrollTrigger`) with reduced-motion support.

## Required Dependencies
- `MdLt` (`1.4.6`) — Core runtime config (`LtGlobalConfig.js`) and CSRF bridge
- `PlgMyTailwind` (`4.0.2`) — Tailwind CSS v4 runtime
- `PlgMyFontAwesome` (`2.0.2`) — Icon library
- `PlgMyGsap` (`3.12.7`) — Offline GSAP + ScrollTrigger
- `PlgLtThemeMode` (`1.0.0`) — Dark/Light theme manager & CSS tokens

## Quick Setup
1. Place the theme inside `packages/themes/ThemeLifetechFrameless`.
2. Activate `ThemeLifetechFrameless` as your site theme in LifeTech OCMS.
3. Ensure `PlgLtThemeMode`, `PlgMyGsap`, `PlgMyTailwind`, `PlgMyFontAwesome`, and `MdLt` are installed and enabled.

## Theme Customization
- **Colors & Surfaces**: Adjust `--lt-bg`, `--lt-surface`, `--lt-text`, `--lt-muted`, and `--lt-border` in `PlgLtThemeMode/Services/theme-tokens.css` or `Components/Layout.html`.
- **Theme Toggle**: Any button with `data-lt-theme-toggle` switches between Dark and Light mode; programmatic control is available via `window.LT_THEME.toggle()`.
