/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
// Works with and without a graphics card. On a Mac or PC, pass --gl=angle for speed.
Config.setChromiumOpenGlRenderer("swangle");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);
