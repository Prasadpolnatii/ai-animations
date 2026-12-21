# Where Jesus Walked

Code-only vertical frame preview with a 3D camera, a locator map, narration and element sounds. No photographs, pre-rendered frames, videos, audio recordings or external libraries are used in the browser. The film timing is 24 frames per second, with 49 segments of seven seconds each including the opening and closing titles. Locations repeat when the story returns to a place.

## Build

Run these commands with Python 3 from the extracted folder.

    cd source
    python3 build.py

Open Walked-Frame-Review.html one directory above source in a recent browser with hardware acceleration and WebGL 2. The file contains all code and data. If local HTML files are blocked, serve the extracted folder with a local HTTP server. The two download links on the hosted review page are specific to the cloud delivery folder.

## Edit

- viewer.js sets the camera timing, map projection, lighting, boundaries, markers and text. The `cam` object holds the camera mode: `cinematic` (each scene flies in from the previous place over a tilted 3D map, then cranes down and orbits the model) or `original` (overhead map, then descent). It also holds the viewer's own orbit, tilt and zoom offsets. The locator inset is shaded once at start-up from heights.json by `buildInset`; `journey` draws the dotted line from the previous scene, and `lightning` times the storm flashes.
- globe.py builds globe.json from Natural Earth admin-0 countries (the 1:50m file for the world, the 1:10m file for Egypt, Israel, Palestine, Jordan, Lebanon and Syria): `python3 globe.py ne_50m_admin_0_countries.geojson ne_10m_admin_0_countries.geojson`. In cinematic mode the opening is a lit 3D WebGL globe that spins in and zooms to the Holy Land, then dissolves into the terrain; the closing reverses it. The map on the globe is painted in code at start-up (`paintGlobe`) into three texture levels, with the six countries in their own colours and their borders glowing. No image files are used.
- sound.js holds the narration and sound design. The narrator is a speech voice installed in the browser (Web Speech API), reading each scene's title and story. Wind, lake waves, river, rain, thunder, fire, crowd murmur, crickets, birds, transition whooshes, arrival chimes and the chapter chords are synthesized with the Web Audio API. `profile` maps each scene's model name and lighting flags to layer levels; `frame` fires one-shot cues on exact frame numbers during playback.
- shaders.js contains the GLSL for shaded relief, water, sky, moving boats, shadows and materials.
- Two formats share all scenes, camera moves and sound: 9:16 vertical (1080×1920, Shorts and Reels) and 16:9 landscape (1920×1080, YouTube). Pick one in the Format menu, or open the viewer with `?format=16x9`. `LAYOUTS` in viewer.js holds each format's projection (`Asp`, `Scr`) and overlay positions. The landscape frame turns the vertical one sideways: its height shows what the vertical frame's width showed, the close-ups step back a little, and titles sit top-left with a lower third. Save full HD PNG writes the frame at 1080 on the short side.
- review.html controls the scene list, animation, frame grid, full HD export, camera presets (drag to orbit, scroll or pinch to zoom, double-click to reset) and the sound panel.
- features.json stores locations and captions in rows, administrative boundaries in bounds, other geographic linework and compressed vertex positions with material parameters. Positions use a local equidistant approximation in kilometres relative to 35.35 E, 32.25 N. Multiply the longitude difference by 94.18 and the latitude difference by 111.17.
- heights.json contains only numerical terrain data. Each record contains a center, grid dimensions, cell spacing in km and gzipped little endian unsigned shorts encoded with base64, with elevation in metres given by (value >> 1) - 5000. The low bit flags water.
- To regenerate the close-up meshes after changing geometry.py, art.py or models.py, run python3 geometry.py with NumPy installed, then rebuild. Rebuild after changes to any file. Python is unnecessary for viewing the distributed HTML.

## Interpretation and credits

The Gospel accounts leave some sites unnamed. Check the references, site classifications and notes in the viewer. The map is an overview. The dotted line joins each scene to the previous one in story order and is not a travel route. Proposed locations, distant terrain, river widths, colors, building forms, exaggerated relief and settlement scale are illustrative. The border overlays are modern comparisons and do not establish historical boundaries or resolve territorial claims.

Location candidates adapted from OpenBible.info Bible Geocoding under CC BY 4.0, https://www.openbible.info/geo/ . Positions were selected and rounded. Adapted data license https://creativecommons.org/licenses/by/4.0/ . Original paraphrases and a short quotation from Matthew 28:20.

Elevation data from Mapzen Terrain Tiles, https://registry.opendata.aws/terrain-tiles/ . Global GMTED2010 and SRTM terrain data courtesy of the US Geological Survey. NASA Shuttle Radar Topography Mission. Global ETOPO1 terrain data from NOAA. See credits/Mapzen.md. Natural Earth provides country shapes for the globe, coastlines, river and lake outlines and international boundary lines, https://www.naturalearthdata.com/ .

Modern administrative lines are simplified and reprojected from geoBoundaries gbOpen, https://www.geoboundaries.org/ . The credits folder includes original attribution records for Israel, Lebanon, Jordan and Palestine. Palestine governorates supplied by Open Data Watch under CC BY 4.0. Jordan governorates supplied via Wikimedia under CC BY 2.5, https://creativecommons.org/licenses/by/2.5/ .
