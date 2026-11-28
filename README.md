# ai-animations

| Video | Format | Folder |
| --- | --- | --- |
| Every Christian Church in 2,000 Years | 9:16 Short, 60 s | [`every-christian-church/`](every-christian-church/) |
| How Christianity Moved Across the Map | 9:16 Short, 60 s | [`christianity-across-the-map/`](christianity-across-the-map/) |
| Where the 12 Apostles Went (Part 2) | 9:16 Short, 60 s | [`twelve-apostles/`](twelve-apostles/) |

## Video toolkit

Claude Code skills in [`.claude/skills/`](.claude/skills/) load automatically in this repo
(sources and local patches: [`VENDORED.md`](.claude/skills/VENDORED.md)).

| Tool | What it's for | How to use |
| --- | --- | --- |
| **Remotion** (14 official skills) | React-based video: create, animate, caption, render; the stack used by the videos in this repo | `/remotion-best-practices`, `/remotion-create`; new project: `npx create-video@latest` |
| **HyperFrames** (9 skills) | Build or edit videos as HTML, render to MP4; port Remotion projects; rebuild a reference video | `/hyperframes`, or `npx hyperframes init / preview / render` |
| **ffmpeg-skill** | Cut, trim, join, reframe, captions, loudness, platform exports | `/ffmpeg-skill`, or just ask about a video file |
| **shorts** (claude-shorts) | Long video → vertical Shorts/Reels with animated captions | `/shorts` |
| **Three.js skills** (13) | 3D scenes, shaders, R3F | Load automatically on 3D work |
| **Whisper** | Speech → timestamped text | `whisper clip.mp4 --model small --word_timestamps True` |
| **yt-dlp** | Download video/audio from YouTube and other sites | `yt-dlp <url>` |
| **FFmpeg** | Everything above uses it | `ffmpeg` |
| **Earshot** (+ `earshot`, `real-sound` skills) | Make sound effects and *listen* to audio: describe, rank, check realness, check a soundtrack's sync to the picture | `earshot make "…" -o x.wav`, `earshot timeline film.mp4 --cues …`; MCP server `earshot` (20 tools) via [`.mcp.json`](.mcp.json) |

### One-time setup (per machine)

```bash
bash scripts/setup-video-tools.sh
```

This installs FFmpeg and jq if they are missing. It puts Whisper, yt-dlp, faster-whisper, MediaPipe,
OpenCV and CPU-only PyTorch in a virtualenv at `~/.shorts-skill`, links `whisper` and `yt-dlp` into
`~/.local/bin`, and installs npm dependencies for the `shorts` skill and every Remotion project
in the repo. Earshot gets its own venv at `~/earshot/.venv` (CPU PyTorch, with the `listen` and
`mcp` extras, pinned to a reviewed commit), and its two listening models are fetched into
`~/.cache/earshot` (about 1.1 GB). The shared venv prefers Python 3.12, because the `shorts`
skill needs a MediaPipe that has no Python 3.13 build.

The Earshot MCP server is registered for Claude Code at project scope in `.mcp.json`. Claude Code
asks you to approve it once per machine. Its skills are vendored in `.claude/skills/` and not
installed any other way, so there are no duplicates.

To render with an installed Chrome/Chromium instead of letting Remotion download one, set
`REMOTION_BROWSER_EXECUTABLE=/path/to/chrome`.

### In Claude Code cloud sessions

Use the **ai-animations** environment. It allows the extra hosts these tools need:
`download.pytorch.org` and `download-r2.pytorch.org` (PyTorch), `openaipublic.azureedge.net`
(Whisper models), `huggingface.co` plus its CDN hosts (faster-whisper and Earshot models), and
NASA's `science.nasa.gov` / `assets.science.nasa.gov` (satellite imagery). YouTube
downloads with yt-dlp generally won't work from the cloud: video comes from rotating
`*.googlevideo.com` hosts, and YouTube blocks many datacenter IPs. Use yt-dlp locally, or upload
the file.

### Not installed

- **Motion Skills** ([iart-ai/motion-skills](https://github.com/iart-ai/motion-skills)): an index of
  19 packs (56 skills). Add a pack with `npx skills add iart-ai/<pack>`.
- **Ghost Editor** ([kurbaitaev/ghost-editor](https://github.com/kurbaitaev/ghost-editor)): built for
  Apple-silicon Macs. Install it on a Mac into `~/.claude/skills/ghost-editor`.
- **MotionClone** ([LPengYang/MotionClone](https://github.com/LPengYang/MotionClone)): research code
  that needs a CUDA GPU and Stable Diffusion weights.
- **Awesome Claude Video Skills** ([zhuyansen/awesome-claude-video-skills](https://github.com/zhuyansen/awesome-claude-video-skills)):
  a reading list, not a tool.
