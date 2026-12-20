# VPX Tune — VPX 10.9 VR Config Compare & Share

A standalone, zero-build **GitHub Pages** web app for comparing and sharing **Visual Pinball X 10.9** performance settings, **Virtual Desktop** settings, **GeForce Control Panel** overrides, and PC hardware / target FPS goals.

## Features

- **100% client-side privacy:** Drop any `.ini` file (`VrTableManager-VR.play.ini`, `VrTableManager-VR.ini`, `VPinballX.ini`, etc.). Only whitelisted performance & visual keys from `[Player]` and `[PlayerVR]` are read—personal paths, recent tables, room offsets, and controller mappings are discarded.
- **Full & sparse INI support:** Automatically detects sparse override INIs and displays omitted keys as `default`.
- **Safe Merged INI download:** Apply any profile's performance keys onto your own `.ini` while keeping all your personal settings and keybindings intact.
- **Zero-backend sharing:** Generate compressed `#p=...` URLs to share directly on Discord, Reddit, or VPForums without needing a GitHub account.
- **Community directory:** Store curated profiles in `profiles/` and let others submit new ones via pre-filled GitHub Issues.

## Deploying to GitHub Pages

1. Push this repository to GitHub.
2. Open **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **Deploy from a branch**, select **`main`** and **`/ (root)`**, and click **Save**.
4. Update `DEFAULT_GITHUB_REPO` in [`js/share.js`](js/share.js) to your `username/repo` slug so the **Submit to Directory** button opens an issue in your repository.

## Adding Community Profiles

1. Place a sanitized profile JSON file in `profiles/<id>.json`.
2. Add a corresponding entry to `profiles/index.json` so it appears in the reference profile dropdown.

## Local Preview

Because the site uses ES modules (`<script type="module">`), open it through any local HTTP server (for example `python -m http.server 8000` or VS Code Live Server) rather than double-clicking `index.html` over `file://`.
