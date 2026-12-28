# Orrery 2.0 preview

[Try the experiments, see screenshots and review measurements](UPGRADE.md) · [Stable branch](https://github.com/sairajbhandalkar61-ctrl/Orrery-Solar-Explorer/tree/main)

An interactive solar system and deep-space atlas by Sairaj Bhandalkar. Rotate the solar system, replay missions, inspect worlds and spacecraft, and compare visual models with astronomical measurements.

On a phone, tap **More** to find the six modes, quality controls and experiments. Try **Send a signal to Mars** and predict the round trip.

## Milky Way

Open [the galaxy](https://orrery-sairaj.honestprimrose33.chatgpt.site/#/milky-way), switch to [Near Sun](https://orrery-sairaj.honestprimrose33.chatgpt.site/#/milky-way/near) or go straight to [TRAPPIST-1 e](https://orrery-sairaj.honestprimrose33.chatgpt.site/#/milky-way/TRAPPIST-1%20e). Select a marker or search by planet or star. Drag to rotate, pinch or scroll to zoom, or use the arrow keys and +/− with the canvas focused. Use 0 to reset the camera. The Sun and Solar System button return to the original explorer.

The 12 July 2026 snapshot contains 6,298 planets grouped by 4,716 catalogue host names. The data are selected fields from [NASA Exoplanet Archive PSCompPars](https://exoplanetarchive.ipac.caltech.edu/docs/API_PS_columns.html) via [Thousand Worlds public data and metadata](https://github.com/hamza-ali-shahjahan/thousandworlds-explorer/tree/397e52506346099427ed6e62441211bd6b5ac6d9/public). The individual data points and host coordinates are catalogue values, including estimates. The derived habitability scores from the mirror are excluded. A host's right ascension, declination and distance yield its Galactic Cartesian coordinates. Only the 4,689 hosts with positions appear as markers. All 27 planets missing distances remain searchable.

The synthetic barred disk places the Sun [about 26,000 light-years from the centre](https://science.nasa.gov/svs/milky-way-center-in-multiple-wavelengths/). Exoplanet sizes, colours and orbit spacing are illustrative. Model orbits use a common plane and reference direction with illustrative phases, measured periods where available and circular fallback for missing eccentricity. Missing periods produce stationary planets and dashed tracks. For multi-star hosts the display uses a single representative star.

The map and data load on demand. WebGL 2 accelerates the disk on compatible devices. Canvas fallback starts the disk paused to limit CPU use. The information panel can request a session update from [NASA TAP](https://exoplanetarchive.ipac.caltech.edu/docs/TAP/usingTAP.html). If the request fails, the local snapshot stays available. To refresh the bundled data on a networked development machine, run `node scripts/refresh-exoplanets.mjs` with Node 24, review the diff and run `node tests/exoplanets.mjs`.

## Observe

On the desktop map, use **Gravity well**, **Wireframe** and **Clipper** to switch layers. On a phone, tap **Observe** to find those controls and enable **AU labels**. Distances follow the simulation date. The NOAA panel uses a separate observation clock. Open the information button or **Observe** to check the measurement times and feed status.

The solar well exaggerates depth. The polar light, moon phases and cyan Earth–Jupiter route are illustrations. Select **Europa Clipper** or use **Replay Clipper’s Earth flyby** in Observe to inspect the bundled JPL Horizons samples for 2–4 December 2026. The mission sketch on the main map stays separate from that time series.

## Explore

| View | What to try |
| --- | --- |
| Solar system | Drag in any direction, zoom or pinch, then select a planet. Use the 360° menu for camera positions, a saved image or a link with your current date and view. |
| Universe map | Filter 112,401 Sloan Digital Sky Survey records, sweep through lookback time and select a point to see its redshift. |
| Expedition | Use the arrow keys to travel between ten stops. Press F or tap Scan to reveal two features at each stop. The mission log stays on your device. |
| Deep space | Tune a synthetic pulsar signal, change a galaxy encounter or compare a clock near a black hole with a distant clock. |
| Research | Compare position errors against JPL Horizons, inspect mission interpolation tests or export animation timing for your device. |

## Run locally

Serve this folder with any static HTTP server. For example, with Python 3 installed, run the following from the repository root.

```sh
python -m http.server 8000
```

On Windows, use `py -m http.server 8000` if needed. Visit [the solar system](http://localhost:8000/), [the map](http://localhost:8000/#/universe) or [the research dashboard](http://localhost:8000/#/research). Opening the HTML file directly can interfere with browser module loading.

## Deploy

The explorer runs as a static website. Optional Vercel functions are described in [the setup guide](UPGRADE.md). The root contains `index.html` and the complete assets. On Vercel, use the Other framework preset with the repository root as the output directory. There is no build command and the site needs no API keys. The externally hosted reference viewers require a network connection and may depend on the host’s embed policy.

## Research and limitations

- [Project paper](research/atlas/report.html) and [reproduction guide](research/atlas/README.md)
- [Pulsar study](research/paper.html) and [experiment guide](research/README.md)
- [Research archive](research/atlas/Orrery-research.zip)

The initial view compresses orbital distances and enlarges objects. Linear spacing preserves relative orbital distances with enlarged markers. The optional full and planet-specific residual corrections use reference positions from January 2000 through 1 December 2049. The models are for education and experimentation. Use authoritative ephemerides for navigation.

The high-refresh setting targets a 144 Hz display. Browser scheduling, device power settings, screen refresh rate and graphics hardware all affect playback. The timing panel reports animation callback intervals.

## Credits

The in-app Sources and credits panel and the research paper identify the data, imagery and model sources. They include NASA, JPL, ISRO, the Sloan Digital Sky Survey, astroML and the Fermi LAT collaboration. See the [mission models](js/vehicles.js), [observations](js/observations.js), [source links](js/links.js), [Three.js license](js/three-license.txt) and font licenses in [assets](assets/). Third-party materials retain their own terms and attributions. This is an independent educational project.
