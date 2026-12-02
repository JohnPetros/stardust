# @stardust/motion-studio

Local workspace for producing StarDust's pre-rendered videos with
[HyperFrames](https://hyperframes.heygen.com) (Apache-2.0). A video is an HTML page with
CSS and seekable GSAP animations; HyperFrames plays it in headless Chrome, captures it
frame by frame and encodes it with FFmpeg.

No app depends on this package at runtime. The Web App only plays the rendered files,
which are hosted outside Git.

## Requirements

- Node.js 22.19 or newer. The root `.node-version` pins Node 24, the version CI uses.
- FFmpeg, FFprobe and Chrome for local renders. Check them with:

```sh
pnpm --filter @stardust/motion-studio run doctor
```

## Projects

Each video is its own HyperFrames project under `projects/<project>/`, so the HyperFrames
desktop app, which plays a project's `index.html`, opens one video at a time:

- `STORYBOARD.md` holds the video's beats and the decisions behind them. Write it and get
  it approved before building the composition;
- `index.html` is the root composition: it holds the audio and mounts the video's scenes
  from `compositions/`. Each file registers one paused GSAP timeline on
  `window.__timelines`, with `data-start`/`data-duration` on every timed element;
- `assets/` holds the video's own images and audio;
- `assets/shared/` is a copy of the package's `shared/` folder (see below), ignored by Git;
- `hyperframes.json` and `meta.json` are HyperFrames' project config;
- `AGENTS.md` is HyperFrames' guide for coding agents.

| Project                          | Video                                                      |
| -------------------------------- | ---------------------------------------------------------- |
| `stardust-planet-aurora-opening` | Aurora's planet intro (RP-11 of `story-narrative-prd.md`)  |
| `stardust-faisca-character-test` | Character test for Faísca's SVG rig, reused by every video |

## Shared assets

`shared/` holds what every video uses: the style frame, the rocket, the recruit's and
Panda's poses, and Faísca's reference sheet. Edit them only there. HyperFrames serves only files inside a project, so
`scripts/sync-shared.mjs` copies `shared/` into each project's `assets/shared/`, replacing
the previous copy. Compositions reference them as `assets/shared/...`, for example
`assets/shared/images/panda/panda-presenting.png`.

The `new`, `preview`, `open`, `snapshot`, `check:project` and `render` scripts sync first.
Run the sync on its own after changing `shared/` while the desktop app is open:

```sh
pnpm --filter @stardust/motion-studio run sync:shared
```

## Usage

Scripts take the project directory, relative to this package:

```sh
pnpm --filter @stardust/motion-studio run new <name>
pnpm --filter @stardust/motion-studio run preview projects/<name>
pnpm --filter @stardust/motion-studio run check:project projects/<name>
pnpm --filter @stardust/motion-studio run snapshot projects/<name> --at 1,3,5
pnpm --filter @stardust/motion-studio run render projects/<name>
pnpm --filter @stardust/motion-studio run open projects/<name>
```

The tests of `scripts/sync-studio.mjs` live with the repository's other script tests, in
`scripts/tests/motion-studio-sync-studio.test.mjs`; run them with `pnpm run test:scripts`.

### The desktop app's copy

The HyperFrames desktop app keeps its own copy of each project in its Studio home
(`C:\Users\<you>\.hyperframes-studio\<project>` on Windows), so edits made in the app and
edits made here don't reach each other. Sync them with:

```sh
pnpm --filter @stardust/motion-studio run studio:pull <project>          # app -> repository
pnpm --filter @stardust/motion-studio run studio:push <project>          # repository -> app
pnpm --filter @stardust/motion-studio run studio:push <project> --apply
```

Without `--apply` they only list new, changed and deleted files. With it, the target
becomes a mirror of the source, so pull before editing here if you changed the video in
the app, and push before opening it in the app. A push syncs `shared/` first and includes
`assets/shared/`; a pull never copies `assets/shared/` back and lists any file the app
changed there, since `shared/` is its source. Caches, renders and HyperFrames artifacts
are never synced. Under WSL the script finds the Studio home in `/mnt/c/Users/*/`; set
`HYPERFRAMES_STUDIO_DIR` to use another folder.

`open` hands the project to the HyperFrames desktop app and stops a running preview,
since both cannot edit the same project. After editing in the app, run
`pnpm exec hyperframes catch-up projects/<name>` before changing the project here.

Renders go to `projects/<name>/renders/`, which is ignored, as are check and snapshot
artifacts.

## Audio

Project audio is synthesized with FFmpeg by a versioned script, so there are no
third-party licenses to track:

```sh
bash scripts/generate-stardust-planet-aurora-opening-audio.sh
```

## Notes

- Keep compositions deterministic: no `Date.now()`, `Math.random()` or network fetches
  besides the pinned GSAP script.
- For SVG groups, set GSAP's `transformOrigin` with `gsap.set` before any tween renders.
  Setting it later makes GSAP's `smoothOrigin` add a permanent offset.
- A scene that GSAP measures must stay mounted (hide it with `opacity`), so its SVG
  bounding boxes are real when the timeline is built.
