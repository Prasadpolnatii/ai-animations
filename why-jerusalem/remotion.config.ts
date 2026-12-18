/**
 * All configuration options: https://remotion.dev/docs/config
 */
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);
// WebGL for the three.js terrain: SwiftShader works on GPU-less servers.
// On a machine with a GPU, "angle" is much faster.
Config.setChromiumOpenGlRenderer("swangle");
