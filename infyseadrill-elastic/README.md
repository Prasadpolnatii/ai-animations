# InfySeadrill, elastic cut

A 13.9 s logo animation (1080p60) drawn by a small C++20 vector animator. Flat shapes on white, in the logo's own colours.

- **Infosys to Infy**: the full name springs up and holds, then the "y" slams left and squeezes it to "Infy".
- **Infy** (technology): the letters light up as a circuit with data pulses.
- **Sea** (ocean): a drop splashes, the ocean rises and the letters fill with water.
- **drill** (rig): the letters stand on an offshore platform, the derrick builds on "ill", and the drill strikes gold that becomes the star.

`./render.sh` builds, renders and mixes `infyseadrill-elastic.mp4` (needs g++ and ffmpeg).

- `src/main.cpp`: timing (`namespace at`), scene, camera and rasteriser
- `assets/glyphs.txt`: letter outlines traced from the logo
- `audio/`: ElevenLabs sound effects, placed by the cue list in `render.sh`
