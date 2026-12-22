# "Where Jesus Walked" thumbnails E and F

Replace the clay Jesus figure of thumbnails A, C and D with the owner's low-poly art, on a rebuilt 3D land.

- `out/walked-thumbnail-e*.jpg`: Jesus pointing + the cartoon viewer (successor of D, recommended)
- `out/walked-thumbnail-f*.jpg`: Jesus walking (successor of A)

Rebuild: put `features.json` (branch `claude/hopeful-turing-tip62q`, `walked/source/`), `regions.py` (branch `claude/bold-galileo-66ddv2`, `video/walked/`)
and `three.module.js` (npm `three@0.170`) in a work folder, then `python3 land.py WORK && sh build.sh WORK`. Needs numpy and opencv.

Keep this credit in the video description: Sentinel-2 cloudless 2016 by EOX IT Services GmbH, https://s2maps.eu
(contains modified Copernicus Sentinel data 2016), CC BY 4.0, colour-graded. Elevation: Mapzen terrain tiles. Frontiers are approximate for c. AD 30.
