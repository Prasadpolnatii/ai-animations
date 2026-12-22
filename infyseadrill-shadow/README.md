# InfySeadrill, "The shadow knows"

A 16 s logo film (1080p60) in one continuous shot. The gold star is a lamp, the letters are solid, and their shadows show what each word means.

- "Infy" casts the shadow "Infosys", which snaps to "Infy" and grows into a circuit.
- "Sea" casts an ocean and a leaping whale.
- "drill" casts an offshore rig that strikes gold.
- The star flies up, docks on the "i", and the lights come on: the logo in its exact brand colours.

`./render.sh` builds and renders (about 12 minutes on 4 cores); `./mix.sh` rebuilds only the sound.

- `src/art.hpp`: timing (`namespace at`) and the animated shadow artwork
- `src/main.cpp`: the renderer. Letters are ray-marched from outline distance fields; every wall and floor point looks back at the lamp through the shadow artwork, so perspective, soft edges and light beams follow the lamp.
- `audio/`: music and effects from ElevenLabs
