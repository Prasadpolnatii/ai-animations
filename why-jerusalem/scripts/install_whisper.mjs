// Installs whisper.cpp (C++ speech recognition) + an English model for word-level timestamps.
import { installWhisperCpp, downloadWhisperModel } from "@remotion/install-whisper-cpp";
import path from "node:path";
const to = path.join(process.cwd(), "whisper.cpp");
await installWhisperCpp({ to, version: "1.7.6" });
await downloadWhisperModel({ model: "medium.en", folder: to });
console.log("whisper ready at", to);
