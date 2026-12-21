# Where Jesus Walked

Code-only vertical frame preview. No photographs, pre-rendered frames, videos, or external libraries are used in the browser. The film timing is 24 frames per second, with 49 segments of seven seconds each including the opening and closing titles. Locations repeat when the story returns to a place.

## Build

Run these commands with Python 3 from the extracted folder.

    cd source
    python3 build.py

Open Walked-Frame-Review.html one directory above source in a recent browser with hardware acceleration and WebGL 2. The file contains all code and data. If local HTML files are blocked, serve the extracted folder with a local HTTP server. The two download links on the hosted review page are specific to the cloud delivery folder.

## Edit

- viewer.js sets the camera timing, map projection, lighting, boundaries, markers and text.
- shaders.js contains the GLSL for shaded relief, water, sky, moving boats, shadows and materials.
- review.html controls the scene list, animation, frame grid and full HD export.
- features.json stores locations and captions in rows, administrative boundaries in bounds, other geographic linework and compressed vertex positions with material parameters. Positions use a local equidistant approximation in kilometres relative to 35.35 E, 32.25 N. Multiply the longitude difference by 94.18 and the latitude difference by 111.17.
- heights.json contains only numerical terrain data. Each record contains a center, grid dimensions, cell spacing in km and gzipped little endian unsigned shorts encoded with base64, with elevation in metres given by (value >> 1) - 5000. The low bit flags water.
- To regenerate the close-up meshes after changing geometry.py, art.py or models.py, run python3 geometry.py with NumPy installed, then rebuild. Rebuild after changes to any file. Python is unnecessary for viewing the distributed HTML.

## Interpretation and credits

The Gospel accounts leave some sites unnamed. Check the references, site classifications and notes in the viewer. The map is an overview. Proposed locations, distant terrain, river widths, colors, building forms, exaggerated relief and settlement scale are illustrative. The border overlays are modern comparisons and do not establish historical boundaries or resolve territorial claims.

Location candidates adapted from OpenBible.info Bible Geocoding under CC BY 4.0, https://www.openbible.info/geo/ . Positions were selected and rounded. Adapted data license https://creativecommons.org/licenses/by/4.0/ . Original paraphrases and a short quotation from Matthew 28:20.

Elevation data from Mapzen Terrain Tiles, https://registry.opendata.aws/terrain-tiles/ . Global GMTED2010 and SRTM terrain data courtesy of the US Geological Survey. NASA Shuttle Radar Topography Mission. Global ETOPO1 terrain data from NOAA. See credits/Mapzen.md. Natural Earth provides coastlines, river and lake outlines and international boundary lines, https://www.naturalearthdata.com/ .

Modern administrative lines are simplified and reprojected from geoBoundaries gbOpen, https://www.geoboundaries.org/ . The credits folder includes original attribution records for Israel, Lebanon, Jordan and Palestine. Palestine governorates supplied by Open Data Watch under CC BY 4.0. Jordan governorates supplied via Wikimedia under CC BY 2.5, https://creativecommons.org/licenses/by/2.5/ .
