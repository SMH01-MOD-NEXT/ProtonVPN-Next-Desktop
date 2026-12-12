# TASK_PLAN — 1:1 port of the Android (Compose) design to Desktop

Source of truth: `ProtonVPN-Next-Android/app/src/main/java/ru/protonmod/next/ui` (+ `res/`).
Scope: UI only (Electron + React). No VPN logic changes.

## Phase 1 — Foundation
- [x] Theme tokens 1:1 with `ProtonNextTheme.kt` (`ProtonColors` for all 13 themes, incl. light Surfshark/Nord)
- [x] Proton icon set generated 1:1 from Android vector drawables (`res/drawable/ic_proton_*.xml`)
- [x] Default window = phone width 412 dp x 768 px (was 412x915: too tall on desktop), resizable, clamped to work area
- [x] Adaptive device type 1:1 with `AdaptiveUtils.kt` (WindowWidthSizeClass.Expanded >= 840dp => Tablet)
- [x] `liquidGlass` modifier port (`LiquidGlass.kt`) as a reusable style helper
- [x] Material3 type scale + Roboto (default) and Nothing fonts, Compose tween/spring curves (`theme/motion.js`)

## Phase 2 — Shell & navigation
- [x] `LiquidGlassBottomBar` port (70dp pill, 32dp radius, 0.85 glass, 15dp shadow, 40dp selected circle, spring colour, slide+fade visibility, max width 600/400)
- [x] NavHost transitions 1:1 (fadeIn 220ms / fadeOut 180ms)
- Note: AI long-press mode of the bottom bar is not ported (no AI assistant backend on desktop).

## Phase 3 — Dashboard
- [x] Shared components: Material ripple, modal bottom sheet (drag to dismiss), flag icon, IconButton / TextButton, Crossfade / AnimatedContent
- [x] Dashboard strings synced from Android (7 locales)
- [x] Phone layout (`PhoneDashboardLayout`): map 60% height + bottom fade, status overlay gradient (500ms), `VpnStatusTop`, scroll content from 55% (min 400dp), cards padding 16/8
- [x] Connection status card: status text, location chip with obscurable IP, quick-connect selector, main button (Pause not ported: no backend support)
- [x] Recent connections card (+ "show all" bottom sheet on phone, max 3 rows; 10 scrollable rows on tablet)
- [x] Stats card: traffic / analytics / usage slides with crossfade, smooth area charts
- [x] Tablet layout (`TabletDesktopDashboard`): 380dp left column (connection, recents, stats) + map panel with status pill and IP overlay, staggered enter
- [x] Quick connect bottom sheet (fastest / recent / server)

## Phase 4 — Other screens (phone + tablet)
- [x] Countries: `CountriesListContent` (brand gradient, 12dp list, 140dp bottom padding), country / city / server glass cards (radius 20, alpha 0.2/0.4, no ripple), `LoadIndicator` + flat `LoadProgressBar` (<40 / <70 thresholds), `NavigationHeader` / `MainHeader`, Cities <-> Servers bottom sheet (slide spring MediumLow + fade 300, SizeTransform)
  - Not ported (no backend): Tor connection mode, WARP card, custom configs, availability badges, load display mode setting (always ALL). Desktop search field dropped; header action slot refreshes loads.
- [x] Profiles
- [x] Settings + sub-screens (main screen, protocol, port, theme, certificate, about, licenses, privacy policy, connection verification)
  - [x] Custom DNS (`DnsSettingsScreen.kt`; DoH provider list and DoT fallback not ported: the desktop resolves the API without them)
  - [x] Obfuscation (`ObfuscationSettingsScreen.kt`; protection method Off / AWG, config dropdown, easy / advanced tuning, I1 tools, save / save as. Not ported (no backend): proxy chain, header protection / content padding, timings)
  - [x] Split tunneling main / apps / IPs / domains (`SplitTunneling*Screen.kt`; desktop keeps the repair / unsupported notices, manual app path entry, per-rule enable switch and the running-apps refresh action)
  - [x] CLI status (desktop-only screen, restyled with the ported settings components)
- [x] Welcome / Login: `WelcomeScreen.kt` setup wizard (welcome, e-mail, password, 2FA, loading with `MorphedGears`, port, obfuscation, theme, complete) over `ExpressiveBackground`, API bypass pill, Skip. `LoginScreen.kt` is unused on Android and was not ported.
  - Not ported (no backend): CAPTCHA step, ByeDPI auto test, server load display and telemetry steps.
- [x] Desktop-only screens restyled with the ported components: CLI status, sudo prompt, crash screen (now localised)
- [x] Remove the legacy MUI / emotion / lucide dependencies and the unused global styles

## Phase 5 — Verification
- [x] `npm run build` + oxlint (green after Phase 3)
- [x] CLI unit tests: `python3 -m unittest` (77 OK)
- [x] NixOS build/test deps in `/etc/nixos/pvpn-next-dev.nix` (applied by user via `nixos-rebuild switch`)
- [x] App smoke test: `npm start` -> splash, backend on 34125, main window
- [x] Visual check of phone and tablet breakpoints (Dashboard OK: 412x915 single column + bottom bar, 1280x800 two columns + tablet bar; Countries OK: list, cities sheet, servers sheet; Phase 4 screens checked at 412x915 and 1280x800 with an offscreen Electron capture against a mocked API and against a real `api-server`)
- [x] Atomic Conventional Commits
- [ ] Manual check on the device by the user: login with a real account (2FA), sudo prompt on connect, split tunneling edits on a live connection

## Phase 6 — Default window size
- [x] Rendered the phone dashboard offscreen at 412 x 915 / 840 / 780 / 768 / 740 / 700 / 660 and 400x720, measured card, main button and bottom bar
  - Card starts at 55% of height (min 400), so it clears the bar with a 16 dp gap only from h >= 764 (0.55h + 234 + 16 <= h - 94)
  - 915: 104 px empty band above the bar; 740: button touches the bar; <= 700: card is under the bar
- [x] Default 412x768 (about 9:16.8): card bottom 656, bar top 674. Countries, Profiles and Settings scroll as before

## Gap audit vs Android (no backend in the CLI API, not ported)
- NetShield, IP lookup, IP rotation, server scan, WARP, AI assistant, ByeDPI test, backup, debug, error reporting, server load display mode, captcha
- Country spoofing: the API stores `spoof_country`, but nothing in the CLI uses it, so a screen would be a no-op switch

