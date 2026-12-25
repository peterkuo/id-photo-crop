# ID Photo Crop

[Open ID Photo Crop](https://peterkuo.github.io/id-photo-crop/) · [All apps](https://peterkuo.github.io/webApps/)

A lightweight, 100% local ID photo cropper and 4×6" (300 DPI) print sheet generator for phones, tablets, and desktops. Crop photos to official millimeter specs with head-ratio guides, adjust light and warmth, optionally replace plain-wall backgrounds with a fast Canvas flood fill, and export ready-to-print JPGs directly in your browser. **Photos never leave your device.**

> **Beta (`v001 · Beta`)**: Fully functional first public preview. Full 18-language UI copy (currently English + Traditional Chinese deep localization, English fallback for feature labels on the other 16 locales) and further visual polish will follow in later releases.

## Features

- **Standard ID / passport specs (300 DPI)**:
  - Taiwan 2" Head (`35×45 mm`, `413×531 px`, ID / Passport) — **8 photos** per 4×6" sheet
  - Taiwan 2" Half-body (`42×47 mm`, `496×555 px`, resume / license) — **6 photos** per 4×6" sheet
  - Taiwan 1" ID (`28×35 mm`, `331×413 px`) — **12 photos** per 4×6" sheet
  - US Visa / Passport (`2×2 in`, `600×600 px`) — **6 photos** per 4×6" sheet
  - Japan Visa (`45×45 mm`, `531×531 px`) — **6 photos** per 4×6" sheet
  - Schengen / EU Passport (`35×45 mm`, `413×531 px`) — **8 photos** per 4×6" sheet
- **Head-ratio alignment guides**: Toggleable green oval, crown/chin bands, eye line (including US eye-height band), and centerline. Guides never appear in exported JPGs.
- **Fast photo adjustment**: Drag, zoom (wheel, slider, pinch), rotate 90°, straighten (`±15°`), flip, recenter, brightness, contrast, and warmth (great for removing warm indoor lighting).
- **Lightweight solid-wall background replacement**: Edge-connected pure Canvas flood fill with tolerance, edge feathering, and manual eyedropper sampling (White / Blue / Red / Original). No 40MB+ ONNX/ML models — fast and memory-safe on mobile browsers.
- **True 300 DPI export**: Both the **4×6" print sheet** (`1800×1200 px` or `1200×1800 px`) and **single photo** JPGs embed JFIF 300 DPI density metadata so photo kiosks preserve exact millimeter scale. Optional cut guides and 0/1/2 mm gap.
- **Built-in sample portrait**: Opens ready to test immediately before uploading your own photo (also supports drag & drop and clipboard paste).

## Privacy

- All image processing happens **100% locally** in your browser memory. Photos are never uploaded to any server and never saved in `localStorage`.
- Only non-sensitive UI preferences (language, selected size, guide/cut-line toggles, gap) are stored locally.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/id-photo-crop/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, photos, file names, and user actions. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it. If you have uploaded a photo, reopen the app after saving to avoid losing your work. Both modes can use their last complete copy offline.

With the page focused, use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone fixed-version HTML file. The saved file never updates itself, even online.

For iPhone and iPad, use Safari’s Share menu → **Add to Home Screen**. For Android phones and tablets, open Chrome’s menu → **Install** or **Add to Home screen**.

## Version history

Open Help (?) and expand **Version history** while online. Choose **Open** to try a fixed older release in a separate tab or **Download** its standalone HTML.

## Limitations

- Background replacement is designed for evenly lit plain walls. Complex backgrounds or messy hair edges are better handled with a plain wall photo taken in even daylight.
- For US 2×2" (`600×600 px`) 6-up layout on 4×6" (`1800×1200 px`), the app automatically uses a `0 mm` gap with hairline dashed cut guides; watch kiosk preview for 1–2% borderless trimming.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Open [the local preview](http://127.0.0.1:4173/). Publish from a clean `main` branch with `node tools/publish.mjs` after filling `tools/directory-names.json` (18 localized names).

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
