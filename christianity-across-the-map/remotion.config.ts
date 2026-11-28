/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);
// Use an installed Chrome/Chromium when one is configured (e.g. in cloud sessions,
// where Remotion can't download its own). Unset: Remotion manages the browser itself.
Config.setBrowserExecutable(process.env.REMOTION_BROWSER_EXECUTABLE || null);
