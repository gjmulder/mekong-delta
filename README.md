# Cửu Long — a journey down the Mekong through Vietnam

A 3D boat journey down the Mekong River from the Cambodian border at
Vĩnh Xương to the East Sea at Cửa Đại. Nine stops show the history of the
delta and the people who live and work on the river.

![Cái Răng floating market](docs/cai-rang-market.jpg)

| Stop | Place | What you see |
|---|---|---|
| 1 | Vĩnh Xương – Tân Châu | Border gate, black silk (lãnh Mỹ A) drying on racks, floating houses |
| 2 | Châu Đốc | Fish-farm rafts, Cham stilt village and mosque, Bà Chúa Xứ temple under Sam Mountain, Vĩnh Tế canal |
| 3 | Óc Eo – Ba Thê | Funan-era brick foundations, a ghost of a Funan trading ship, rice farmers, buffalo, ducks, egrets |
| 4 | Sa Đéc | Huỳnh Thủy Lê house (*L'Amant*), French-era shophouses, raised flower beds, flower boats |
| 5 | Cái Răng | Floating market with bẹo poles, noodle boats, Ninh Kiều wharf, Cần Thơ bridge |
| 6 | Vĩnh Long – Cái Bè | Mang Thít brick kilns, brick and pottery boats, orchard homestay with hammocks |
| 7 | Mỹ Tho – Thới Sơn | Island pavilion with đờn ca tài tử musicians, rowed sampans, pagoda, Rạch Miễu bridge |
| 8 | Bến Tre | Coconut candy workshop, coconut boats, nipa palm canals, monkey bridge |
| 9 | Cửa Đại | Mangroves, stake nets, fishing fleet with painted eyes, sunset over the delta |

Between stops: stilt houses, lift nets, fishermen casting nets, sand barges,
water hyacinth, rice paddies, side canals with monkey bridges.

The Mekong does not touch the Vietnam–Laos border, so the journey starts where
the river enters Vietnam from Cambodia. The river in the scene is one stylised
channel; the corner map shows the real position of each stop.

## Languages

Vietnamese is the default. The **EN** button (or `?lang=en`) switches to
English, and the choice is remembered. The Vietnamese text is written as formal
documentary narration for a Vietnamese audience, not translated word for word;
its "Tiếng miền Tây" box explains Southern river terms in place of the English
vocabulary list. Vietnamese place names are marked `translate="no"` so browser
machine translation leaves them intact. `?notranslate` turns machine
translation off for the whole page, to check the real text.

## Controls

- **Cruise** (or <kbd>Space</kbd>): the boat travels and pauses at each stop.
- **Scroll** or <kbd>↑</kbd> <kbd>↓</kbd>: move along the river.
- **Drag**: look around. <kbd>←</kbd> <kbd>→</kbd>: previous / next stop.
- <kbd>H</kbd>: hide the interface. **Timeline** shows the history of the delta.
- On a phone: swipe to look, tap a stop number to jump, tap the story header to open it.

## Phones and slow connections

- The page is usable as soon as the JavaScript (about 0.9 MB, under 0.3 MB gzipped as Pages serves it) has loaded.
  Textures start as flat colours and the three scanned models start as simple
  shapes; the real files stream in after the journey starts.
- Phones and small screens get a lighter scene: lower resolution, no shadows,
  shorter view distance, less vegetation and traffic. Slow or data-saver
  connections also skip the banana model (1.2 MB).
- Force a tier with `?q=lite` or `?q=full`. `?debug` logs the build time of each phase.
- Over https, `sw.js` caches `assets/` and `vendor/` so a second visit loads
  them from the phone. Change `CACHE` in `sw.js` whenever a file in those
  folders changes.

## Run locally

ES modules need a web server; opening `index.html` from disk will not work.

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Publish on GitHub Pages

1. Create a repository on GitHub and push this directory to its `main` branch.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`.
4. The site appears at `https://<user>.github.io/<repository>/` after a minute or two.

There is no build step. `.nojekyll` stops Pages from running Jekyll.
three.js r170 is served from `vendor/`; only the fonts load from a CDN (Google Fonts).

## Layout

```
index.html        page, overlays, import map
css/style.css     interface
js/main.js        renderer, camera, controls, main loop
js/river.js       route, terrain heightfield and shader, water shader
js/sky.js         sky, sun, fog and light per stop
js/stops.js       the nine stops: text, timeline, set building
js/minimap.js     schematic delta map
js/ui.js          panels, buttons, river sound
js/i18n.js        language choice and interface strings (vi, en)
js/text-vi.js     Vietnamese text for the stops and timeline
js/quality.js     lite or full tier, from screen, pointer and connection
js/assets.js      streams the CC0 assets in behind colour and shape stand-ins
js/world/         procedural builders: people, boats, houses, vegetation, ambient life
assets/           CC0 textures and models from Poly Haven
vendor/three/     three.js r170 (MIT): the build and three add-ons
sw.js             service worker: caches assets/ and vendor/
docs/             screenshots
```

## Credits

Textures and three models (vase, bananas, fern) are CC0 from
[Poly Haven](https://polyhaven.com); see [CREDITS.md](CREDITS.md) for each
file and its authors. Everything Mekong-specific is built in code.

Facts are simplified from published sources. Province names follow Vietnam's
2025 provincial merger.
