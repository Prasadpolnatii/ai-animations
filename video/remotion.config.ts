/**
 * All configuration options: https://remotion.dev/docs/config
 */
import fs from "node:fs";
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(92);
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);

// Cloud sandbox: use the pre-installed headless shell (Remotion's own download host is blocked there).
const SHELL = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
if (fs.existsSync(SHELL)) {
  Config.setBrowserExecutable(SHELL);
}
