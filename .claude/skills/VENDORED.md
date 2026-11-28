# Vendored video skills

Third-party Claude Code skills copied into this repo, so every session in it can use them.
Each skill folder keeps its upstream `LICENSE`. Installed 2026-11-27 from the "10 GitHub repos
for Claude video editing" list.

| Skills | Upstream | Commit | License |
| --- | --- | --- | --- |
| `hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use`, `remotion-to-hyperframes`, `reverse-any-video`, `slideshow`, `style-sampling`, `figma` | [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) `skills/` | `3e77cf2` | Apache-2.0 |
| `ffmpeg-skill` | [kajisho5/ffmpeg-skill](https://github.com/kajisho5/ffmpeg-skill) v4.20.3 (its own `--project` installer) | `a2ecaa7` | MIT |
| `shorts` | [AgriciDaniel/claude-shorts](https://github.com/AgriciDaniel/claude-shorts) (same files as its `install.sh`) | `a369fad` | MIT |
| `threejs-*` (13 skills) | [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) | `0e18186` | MIT |
| `earshot`, `real-sound` | [Leonxlnx/earshot](https://github.com/Leonxlnx/earshot) `skills/` (the tool itself is installed by `scripts/setup-video-tools.sh`; MCP server in `/.mcp.json`) | `7a7f7c5` | MIT |
| `remotion-*` (14 skills, v4.0.547; `remotion-to-hyperframes` is HyperFrames') | [remotion-dev/skills](https://github.com/remotion-dev/skills) (same files as `npx remotion skills add`) | `a3f4098` | [Remotion License](https://www.remotion.dev/docs/license) (no separate LICENSE in that repo) |

## Local patches

All in `shorts/`, each a small change so it works from this repo and on Linux:

1. `SKILL.md`: the pre-flight root lookup also checks `<repo>/.claude/skills/shorts` (upstream only
   looked in `~/.claude/skills` and the current directory).
2. `remotion/render.mjs`: `openBrowser()` uses `$REMOTION_BROWSER_EXECUTABLE` when it is set,
   instead of always downloading Chrome Headless Shell (blocked in sandboxed cloud sessions).
3. `scripts/validate.sh`: reads `ffprobe` values with `-of default=nw=1:nk=1`. With FFmpeg 6.1,
   `csv=p=0` adds a trailing comma (`1080,`), so every file failed the resolution and codec checks.

## Updating

Re-copy the upstream folders listed above, then re-apply the patches. For ffmpeg-skill,
`npx ffmpeg-skill --project` from the repo root refreshes `.claude/skills/ffmpeg-skill`.
After `npx remotion upgrade` in a project, refresh the `remotion-*` skills from
remotion-dev/skills too, so the guidance matches the installed version.
