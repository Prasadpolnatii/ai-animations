# ai-animations

Christian history map videos for the Called to Serve channel, built with Remotion, React,
TypeScript and Three.js. 1080x1920, 30 fps.

**Read `HANDOFF.md` only when working on a video**: project status, engine notes, environment setup.

## Folders

| Folder | What it is |
| --- | --- |
| `jonah/` | Newest project here; copy it to start a new map video |
| `twelve-apostles/` | Part 2 |
| `christianity-across-the-map/` | Part 1 |
| `every-christian-church/` | First Short |
| `scripts/setup-video-tools.sh` | Installs FFmpeg, Whisper, Earshot (large download; run only if needed) |

Each video is its own npm project: `cd` into it, then `npm ci`.

Other videos live on other branches. Before saying something doesn't exist, check
`git ls-remote --heads origin`.

## Rules

- Send a half-res preview with full audio first. No final or heavy render until the user confirms.
- One tag or card on screen at a time; no text over text.
- Say whether a claim is scripture or tradition.
- Commit on the session's own branch. Open a PR only when asked.

## Checks before committing

In the project folder: `npx tsc`, then `npx remotion compositions src/index.ts`.

Some asset names are built at runtime (for example `bloom-${accent}`), so a name search alone
does not prove a file is unused.
