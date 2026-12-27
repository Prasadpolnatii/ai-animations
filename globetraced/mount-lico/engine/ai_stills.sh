#!/bin/bash
# AI stills with the free local engine of Open-Generative-AI (stable-diffusion.cpp + Z-Image Turbo, its own settings: 8 steps, cfg 1, euler, simple)
# ai_stills.sh SD_CLI MODELS OUT W H names...
SD=$1; M=$2; O=$3; W=$4; H=$5; shift 5; mkdir -p $O
S="Realistic expedition documentary photograph, natural light, fine detail, 35mm lens, no text, no watermark."
declare -A Q
Q[climbers]="Looking up a colossal vertical pale grey granite cliff with dark vertical water streaks. Two small rock climbers wearing helmets and harnesses, seen from behind, hang on long ropes high on the wall. Green rainforest treetops spill over the cliff edge far above, bright hazy sky. Vertigo, huge scale. $S"
Q[climb_up]="Looking straight down from the top of a sheer granite cliff. A person seen from above with helmet, backpack and climbing harness pulls themselves up a taut rope, face hidden by the helmet. Far below, a patchwork of green African savanna, red soil and small fields in haze. Dizzying height. $S"
Q[forest]="Inside a pristine African mountain rainforest, very old tall trees with buttress roots, hanging lianas, ferns, moss, shafts of golden sunlight through morning mist, a narrow gap leading deeper into the forest, two tiny explorers with backpacks seen from behind in the distance. $S"
Q[butterfly]="Extreme macro photograph of a small brown and orange African forest butterfly with delicate eyespots resting on a wet green leaf, dew drops, dark blurred rainforest background with soft bokeh. $S"
Q[stream]="A tiny clear stream running through a dark rainforest floor, wet stones, moss, thick brown fallen leaves. Beside the stream, half buried in the leaves, several smooth round brown shapes that look like rocks. Low camera close to the ground, mysterious soft light. $S"
Q[pot]="Close-up of an ancient round clay pot, hand made, plain dark brown earthenware with a simple narrow neck and cracked rim, half buried in wet fallen leaves and moss on a rainforest floor next to a small stream, a soft beam of sunlight falling on it. $S"
Q[pots]="Several ancient plain clay pots of different sizes, dark brown weathered earthenware, one of them upside down, standing among roots and wet fallen leaves on a rainforest floor beside a small stream, covered with moss and soil, soft mysterious light, archaeological discovery. $S"
for n in "$@"; do
  s=$(date +%s); $SD -M img_gen --diffusion-model $M/z_image_turbo-Q4_K.gguf --llm $M/Qwen3-4B-Instruct-2507-UD-Q4_K_XL.gguf --vae $M/ae.safetensors -p "${Q[$n]}" -W $W -H $H --steps 8 --cfg-scale 1.0 --sampling-method euler --scheduler simple --seed ${SEED:-42} --vae-tiling -t 4 -o $O/$n.png > $O/$n.log 2>&1
  echo "$n exit $? $(( $(date +%s)-s )) s"
done
