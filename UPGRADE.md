# Orrery 2.0 project guide

[Phone screenshot](docs/phone.webp) · [Desktop screenshot](docs/desktop.webp) · [Changes from the starting commit](https://github.com/sairajbhandalkar61-ctrl/Orrery-Solar-Explorer/compare/26dfc8d...main)

[Open the public atlas](https://orrery-sairaj.honestprimrose33.chatgpt.site/) or [go straight to the orbit map](https://orrery-sairaj.honestprimrose33.chatgpt.site/#/home). On the map, tap **More** on a phone or use the bottom row on a computer. Use **Auto** first. **Battery Saver** reduces background detail and resolution. **High** favours image detail. Screen refresh rate and sustained frame rate depend on the device.

<img src="docs/phone.webp" alt="Vertical solar map with all planets and the time controls visible" width="230"> <img src="docs/desktop.webp" alt="Desktop solar map with six modes and science shortcuts" width="660">

## Black hole update

Open [Black Hole](https://orrery-sairaj.honestprimrose33.chatgpt.site/#/black-hole). The gas starts moving automatically unless the device requests reduced motion. Tap the play control to start it manually. Use **360°** to sweep around and above the disk. Tap it again to hold that viewpoint while gas continues to flow. Drag to tilt or turn, pinch to zoom and tap the current speed to change it between 0.25× and 4×. **Reset view** restores the opening angle. The spherical lens is a Schwarzschild model. Visible rotation is the gas and camera motion.

The renderer caches a compact light-path table and uses a separate WebGL2 pass for moving gas. A Canvas fallback updates emitting pixels and skips the hidden solar map. The renderer ranges from 320 px phone layouts to desktop and runs in Expedition as well. In a 960 × 540 fixed-view Canvas test with 10 warmup frames and 45 measured callbacks, the mean interval went from 33.33 ms to 18.14 ms. The initial renderer drew at 860 × 484 during the first interaction, then returned to the full resolution. These timings reflect one browser run. A physical phone and sustained high refresh remain unverified.

## What works

| Area | Status | Coverage and limits |
| --- | --- | --- |
| Orrery | Working | Drag, pinch, turn, select, compare, pause, change time, adjust spacing and follow a planet. The default layout compresses distances and enlarges planets. |
| Rendering | Working | A compact atlas opens first. Full textures load on demand with a three-item cache. Orbit paths are cached. The paused map can skip repeated drawing. WebGL2 draws detailed planets and the gravity grid, with Canvas fallback. Earth uses optional night lights and illustrative clouds. The grid compresses mass differences and exaggerates depth. |
| N-Body Sandbox | Working educational model | Nine presets, velocity Verlet, fixed steps, drag-to-launch, compare, edit, step, undo, collision stop, energy and momentum diagnostics. Trails retain the latest 1,000 samples per body. Close encounters need smaller steps for precision. |
| Space Weather | Working with data fallbacks | Kp, active solar wind and OVATION load independently when reachable. The northern forecast is projected in 2D. Unavailable, dated offline examples, stale data and synthetic G5 are labelled separately. The particle display illustrates flow. |
| Roche Lab | Working calculation and illustration | Vary the host, size, material and orbital distance. A fluid limit and contact test drive a seeded breakup animation. Material failure and debris interactions are simplified. |
| Missions | Partial coverage | Nine NASA and ISRO stories, a Vikram descent sketch and three JPL encounter windows. Artemis II includes a rotating Earth–Moon view. Story time and positions between milestones are illustrative. Continuous precision tracks for every mission are unavailable. |
| Surface Eclipse | Working for 12 August 2026 | Three cities, custom observer, local contacts, one-second steps, shadow chase and capture. Smooth lunar limb and approximate horizon. Terrain, detailed refraction and a complete sky catalogue remain open. |
| Mars signal and Photon pulse | Working | Moving-endpoint light time, date slider, predictions and replay. The display compresses distance. There is no real transmission. |
| Planet Studio and Pilot mode | Partial | Design and exchange validated JSON, then launch a world into the sandbox. Fly manually or use autopilot. Descent scenes and resources are illustrative. There is no full atmospheric or landing dynamics solver. |
| Universe and deep space | Working with illustrations | Existing survey map, expedition, research, pulsar, galaxy encounter, spacecraft and black-hole views remain. Try Anatomy for a tidal-stretch illustration or Time dilation for hovering clocks. The lens model assumes a non-spinning mass. The time machine marks speculation. |
| Creative tools | Working | Orbit Art caches strokes. Save a PNG, create a birthday card, record a local passport and enable orbital tones. Image capture composites the map canvases and excludes external viewers. |
| Sharing and NOVA | Partial | Links restore supported starting conditions. They exclude private notes, guesses, birthdays and custom observer coordinates. A complete mid-run intervention log is outside this release. NOVA matches local commands and asks for confirmation. Speech support depends on the browser. The optional server explanation route was tested with a mock only. |

## Reproduce the experiments

1. **How long does a Mars reply take?** Open **Send a signal to Mars**, set the departure to 12 August 2026, predict 20 minutes and click **Send signal** then **Skip to arrival**. Record your error. Move the day slider by 180 days, predict again and compare. Each leg iterates the light time to the moving receiver. A stationary target at 1 AU gives 499.0048 seconds one way.
2. **Can a numerical orbit conserve energy and still miss its target?** In **N-Body Sandbox**, run Control, pause, select Double gravity and inspect the difference from the reference. Undo the edit. For a controlled numerical study, run the physics test below. It compares two time steps against an analytic circular orbit with the same masses and initial speed. This separates numerical error from changing the physics.
3. **Which moon breaks apart first?** Open **Roche Lab**, choose Saturn and comet ice, record the limit and tap **Move inward**. Reset and choose iron-rich material. Watch whether the surface is reached first. The fluid threshold is 2.44 times the planet radius times the cube root of the planet-to-moon density ratio.
4. **Where does totality disappear?** In **Surface Eclipse** select Reykjavík, Oviedo and London. Compare **Max**, then the C2 and C3 contacts where present. Try **Shadow Chase**. A partial eclipse has no totality contacts.
5. **What changes when the frame rotates?** In **Missions**, select Artemis II, open the JPL encounter, scrub to the lunar pass and switch to the rotating frame. Compare the path while holding the timestamp fixed. The telemetry still reports heliocentric speed.
6. **How does a storm differ from a reading?** In **Space Weather**, note each time and status. Simulate G5, then restore NOAA readings. A cached observation or offline example may have a different timestamp from the other feeds.

## Run and test

The app uses static HTML, CSS and JavaScript modules, Canvas, WebGL2 and an existing local Three.js build. No frontend compile step, package manager or credentials are needed to run the explorer. Use HTTP so imports and JSON requests work.

```sh
git clone https://github.com/sairajbhandalkar61-ctrl/Orrery-Solar-Explorer.git
cd Orrery-Solar-Explorer
python -m http.server 8000 --bind 127.0.0.1
```

For the ZIP, start in the extracted folder containing index.html and run only the last line. Windows users can substitute `py -m http.server 8000 --bind 127.0.0.1`. Visit [localhost](http://127.0.0.1:8000/) or [Research](http://127.0.0.1:8000/#/research). Keep the server open. In another terminal at the same project root, use Node 24 and npm for the optional tests.

```sh
node --test tests/*.mjs
npm install --no-save --package-lock=false playwright@1.62.1 eslint@9 globals@17
npx playwright install chromium
node tests/lint.cjs
node tests/browser.cjs
node tests/render.cjs
node tests/measure.cjs
```

The test scripts use the bundled Chromium from Playwright unless CHROME names a different executable. ORRERY_URL can point to another local server. Set SHOTS to a writable directory to capture the browser test screens. For example, in PowerShell use `$env:SHOTS = "$PWD/screens"` before running the browser test. The WebGL test expects a browser capable of WebGL2 and also runs a forced Canvas fallback.

## Measurements

The comparison used a local Python server, fresh Chromium 141 pages, Linux software rendering with SwiftShader enabled and device pixel ratio 1. Three paired runs alternated the starting commit 26dfc8d and preview commit 4db0796. Each measured the initial map after 1.4 seconds of warm-up and 90 animation callback intervals. The table reports medians of the three run means and of their individual 95th percentiles. Browser callbacks include scheduling delays. They cannot establish GPU throughput or how a particular phone performs.

| Opening map | Starting version | Preview |
| --- | ---: | ---: |
| Decoded bytes including HTML | 7,713,226 | 650,105 |
| Resource requests excluding HTML | 44 | 33 |
| 390 × 844 mean interval | 17.22 ms | 16.67 ms |
| 390 × 844 p95 | 16.80 ms | 16.70 ms |
| 1366 × 768 mean interval | 18.52 ms | 18.70 ms |
| 1366 × 768 p95 | 33.30 ms | 33.30 ms |

A final change prevents repeated requests when a texture atlas fails. The initial 2.0 release measured 650,339 decoded bytes across the same 33 resources plus HTML. A follow-up run during verification recorded 18.52 ms on mobile and 22.04 ms on desktop, illustrating timing variability. Initial decoded bytes fell **91.6%** and requests fell **25%**. This measures the initial page only. Compressed network traffic and the complete ZIP size differ. The desktop means varied from 16.67 to 22.41 ms before and 18.33 to 20.55 ms after. There is no clear desktop frame-rate gain. The target of 144 Hz is unverified. A real high-refresh phone, battery readings, thermal testing and GPU memory profiling remain to be done.

To compare with the same baseline, create a second checkout with `git worktree add --detach ../orrery-baseline 26dfc8d`. Serve that directory on port 8001. From this branch run `ORRERY_URL=http://127.0.0.1:8001/ node tests/measure.cjs` then `node tests/measure.cjs` three times each. Use the same browser for both. PowerShell users can set `$env:ORRERY_URL` to each URL before running Node.

### Validation results

- Six Node suites pass. ESLint checks 42 project and test files for undefined variables, duplicate definitions, unreachable code and related issues. There is no TypeScript build in this project.
- Browser checks cover 320 × 568, 360 × 800, 390 × 844, 430 × 932, 844 × 390, 768 × 1024, 1366 × 768 and 1920 × 1080. The default view showed nine labels without pairwise overlap or tested controls outside the viewport. Ten mode cycles left seven DOM canvases. This check cannot rule out GPU or heap leaks.
- A fresh Mars link reproduced the timing with blank private fields. Checks include a simulated network failure, a storm toggle, JPL time and frame selection, planet JSON import/export, PNG download, deep links and the original science views. The separate render test checks shader linking, the night texture, hidden controls, NOVA and a forced no-WebGL2 fallback. Remote viewer availability and actual voice recognition were outside this run.
- In a 365-day two-body circular test, changing the step from 6 to 3 hours reduced maximum relative energy drift from 8.55 × 10⁻¹¹ to 5.34 × 10⁻¹². The final relative position error fell from 5,796.79 to 1,449.21 km. This numerical test measures integration error.
- JPL samples were thinned by holding out alternate interior rows. Cubic Hermite interpolation from adjacent positions and velocities yielded maximum errors of 0.120 km for Voyager 1, 0.218 km for Europa Clipper and 19.810 km for Artemis II. These are within-dataset checks. They do not quantify external trajectory accuracy.
- Model maximum times were 17:48:46 UTC for Reykjavík and 18:27:58 UTC for Oviedo. Differences from the published minute labels were +46 and −2 seconds. First contact, maximum and last contact were each within a minute. London was partial and an observer below the horizon was checked separately.

A useful research extension is to choose a fixed sample budget and compare uniform against adaptive sampling at close approach. Reserve an independent, finer set of epochs before tuning. Report maximum and median position error, storage, and time to first usable frame across missions. The current midpoint checks provide a baseline for that experiment. The older papers in research/ describe their own earlier measurements.

## Data, units and licences

| Material | Origin and treatment |
| --- | --- |
| Orbits and signals | [JPL approximate positions](https://ssd.jpl.nasa.gov/planets/approx_pos.html). The experiments use common uncorrected elements, km, kg and seconds, and approximate TDB by UTC for orbital elements. The pre-existing research corrections remain separate. |
| Mission vectors | [JPL Horizons](https://ssd-api.jpl.nasa.gov/doc/horizons.html) and [API use guidance](https://ssd-api.jpl.nasa.gov/doc/). Each JSON includes the query URL, retrieval time, signature, coverage and units. Samples are geometric heliocentric states in the J2000 ecliptic plane, with Julian dates in TDB and velocities in km/s. Derived replays use 2D projections and enlarged markers. |
| Mission milestones | The [catalogue](js/data/missions/catalog.js) links the individual NASA and ISRO mission pages. The sketches are independently drawn. |
| Eclipse | Fred Espenak, NASA GSFC, [Besselian elements](https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2026Aug12Tbeselm.html), ΔT of 71.4 seconds. Compare local circumstances for [Reykjavík](https://www.timeanddate.com/eclipse/in/iceland/reykjavik?iso=20260812) and [Oviedo](https://www.timeanddate.com/eclipse/in/spain/oviedo?iso=20260812). The timing tests use minute labels for comparison. |
| Space weather | NOAA SWPC [Kp](https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json), [active wind](https://services.swpc.noaa.gov/json/rtsw/rtsw_wind_1m.json), [OVATION](https://www.spaceweather.gov/products/aurora-30-minute-forecast) and [storm scales](https://www.spaceweather.gov/noaa-scales-explanation). Fresh values cache in memory for five minutes. Offline examples are dated separately. Wind speed uses km/s and density uses protons/cm³. The forecast is distinct from a direct observation. |
| Night map | [NASA Earth Observatory, Earth at Night 2016](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/). The preview uses a compressed texture with illustrative lighting and clouds. This is a historical composite. |
| Code and type | [Three.js r160, MIT](js/three-license.txt). Roboto, Inter, DM Mono and Space Grotesk retain their [bundled font notices](assets/). The Roboto web font is supplied with the [SIL Open Font License 1.1](assets/roboto-license.txt). |
| Existing photos, models, survey and research | See [observations](js/observations.js), [spacecraft](js/vehicles.js), [source links](js/links.js) and [atlas documentation](research/atlas/README.md). Retain the per-item credits and notices. No blanket redistribution licence is granted here for third-party work. Review agency and individual asset terms before reuse, including [NASA media guidance](https://www.nasa.gov/nasa-brand-center/images-and-media/). This independent project has no agency endorsement. |

Use `python scripts/horizons.py voyager` from the root to check the cache. The script leaves existing files intact. To fetch a particular job afresh, move just that JSON to a backup outside the repository, run the same command with its filename stem and re-run the mission tests. The importer issues requests serially and validates headers, target, units, centre and time range. Compare retrieval dates and results before accepting changed data.

## Hosting and rollback

The repository root contains the complete static explorer. For a Git deployment on Vercel, use `main` as the production branch with the Other preset. Leave the build command empty and serve the project root. The public atlas uses the packaged mission data and local NOVA rules. The optional API routes require a server runtime.

- The browser reads the packaged vector files directly. Vercel also includes a read-only route, for example `/api/horizons?mission=voyager&from=2443936.5&to=2443937.5`. It reads an allowlist of files, requires dates in Julian TDB and restricts the interval to ten days. There is no arbitrary upstream query.
- The local NOVA guide works without credentials. The optional explanation panel checks for availability on vercel.app hosts only. To enable it deliberately, supply server-side NOVA_ENDPOINT (an HTTPS chat-completions URL), NOVA_MODEL and NOVA_API_KEY. Leave them blank for offline-only rules. Never put secrets in client files. Only four fixed topics can be sent. Responses are plain text, cannot control the map, and are cached in the instance for a day. Each server instance has its own limit of 12 uncached calls per minute. Set an account spending limit before enabling a paid provider. Browser voice recognition may use its own network service.
- To compare with the original map, serve the separate `26dfc8d` worktree described above. If you later promote a Vercel release, record the previous production deployment ID first. To roll back, open the project's Deployments page and restore the recorded known-good deployment. Verify the home map, planet selection, Research and a mobile viewport.
- [Download the project](https://orrery-sairaj.honestprimrose33.chatgpt.site/downloads/) as one ZIP or as separate code and asset archives. Keep the directory structure intact when extracting them.

## Files changed

Run `git diff --name-status 26dfc8d HEAD` from a Git checkout for exact paths. The following list groups them by role.

**Site and configuration** · `.env.example`, `.gitignore`, `.vercelignore`, `README.md`, `UPGRADE.md`, `atlas.css`, `index.html`, `modes.css`, `vercel.json`

**Code** · `js/app.js`, `js/core.js`, `js/craft.js`, `js/horizon.js`, `js/disk.js`, `js/disk-gl.js`, `js/disk-canvas.js`, `js/expedition.js`, `js/lab.js`, `js/render.js`, `js/replay.js`, `js/science.js`, `js/surface.js`

**Experiments** · `js/features/bessel.js`, `js/features/creative.js`, `js/features/eclipse.js`, `js/features/flight.js`, `js/features/grid.js`, `js/features/math.js`, `js/features/missions.js`, `js/features/noaa.js`, `js/features/nova.js`, `js/features/overlays.js`, `js/features/physics.js`, `js/features/roche.js`, `js/features/sandbox.js`, `js/features/signals.js`, `js/features/studio.js`, `js/features/ui.js`, `js/features/vectors.js`, `js/features/weather.js`

**Encounter data** · `js/data/missions/artemis.json`, `js/data/missions/catalog.js`, `js/data/missions/clipper.json`, `js/data/missions/clipperEarth.json`, `js/data/missions/earth.json`, `js/data/missions/jupiter.json`, `js/data/missions/moon.json`, `js/data/missions/voyager.json`, `js/data/missions/voyagerEarth.json`

**Server** · `api/horizons.js`, `api/nova.js`

**Importer** · `scripts/horizons.py`

**Assets** · `assets/Roboto.woff`, `assets/sky.webp`, `assets/webb-icon.webp`

**Planet textures** · `assets/textures/moons.webp`, `assets/textures/night.webp`, `assets/textures/overview.webp`

**Screenshots** · `docs/desktop.webp`, `docs/phone.webp`

**Tests** · `tests/browser.cjs`, `tests/eclipse.mjs`, `tests/horizon.mjs`, `tests/lint.cjs`, `tests/measure.cjs`, `tests/missions.mjs`, `tests/noaa.mjs`, `tests/nova.mjs`, `tests/physics.mjs`, `tests/render.cjs`

## Lighting and motion

The opening and the interactive black hole share a lookup table of Schwarzschild light paths. The thin disk spans 3 to 13 Schwarzschild radii. The renderer samples up to three crossings and compresses the frequency shift into visible brightness. The advancing camera is an illustrated zoom. The emission colors, turbulent density, faint ring and dust are visual approximations. See [NASA’s visualization notes](https://svs.gsfc.nasa.gov/13326/).

The globe renderer uses a GGX highlight, Fresnel reflectance and a soft day/night transition. It estimates water from the Earth day map. Small-scale slopes, roughness and occlusion come from local texture contrast and seeded grain. These maps are artistic and cannot measure elevation, ocean coverage or surface composition.

The fleet uses a generated floating-point panorama, filtered environment lighting and shadow maps. A mirrored pass gives the gallery a reflective floor. On software renderers the gallery uses a screen-space reflection and simpler lighting. Bloom is calculated separately from page text. Color grading and motion effects apply to simulations. Source photographs and research data retain their original values.

Battery Saver reduces the resolution and skips costly reflection and bloom passes. Reduced-motion settings disable automatic playback at launch and turn off drag blur. Use the High setting for larger render buffers and sharper shadows on capable hardware. Frame rate varies with the display and GPU.

Run `node tests/lighting.mjs` to check map channels, HDR range and material assignment. Run `node tests/horizon.mjs` and `node tests/worlds.mjs` to check projection, controls and software fallback.
