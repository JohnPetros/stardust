# Aurora intro video: storyboard

Aurora's planet intro video, played in the Galaxy when the student opens Aurora for the
first time and replayable afterwards. Aurora is the first planet, so this is the first
video every student sees.

- **Source:** RP-11 of [Narrativa e universo das histórias](../../../../documentation/prds/lesson/story-narrative-prd.md)
  and issue [#681](https://github.com/JohnPetros/stardust/issues/681).
- **Format:** about 30 s, 1920×1080, 30 fps, music and sound effects, no narration.

## Brief

| What the video shows                                                                         | Question it leaves            |
| -------------------------------------------------------------------------------------------- | ----------------------------- |
| The academy's orbital shipyard, the parked rocket and Faísca waking when the recruit arrives. | Por que Faísca acordou agora? |

Constraints from the PRDs:

- Understandable from the images alone, with the sound off. No explanatory text or
  captions; a symbol or text appears only as part of the animation.
- Show the place, the rule that governs it and the question. Do not answer the question:
  the recruit's fragment is what reignites Faísca, and that stays secret.
- Show nothing revealed later in the story, including the empty variable in Faísca's
  memory, which the student finds in Aurora's stars.
- Light-hearted, never scary.
- Only Faísca, Panda and the student may appear. The rocket is the single fixed rocket
  every student flies.
- Skipping the video must not cost the student anything: every beat also exists in the
  story.

## Cast and look

**Style.** The cartoon vector style of catalyststuff's stock illustrations:

- One thick, uniform deep plum outline (`#2E1A3C`) with rounded ends on every shape,
  backgrounds included.
- Flat fills with one darker shadow tone per color, plus short white highlight strokes
  and dots.
- Clean, light colors: pale white and lavender walls, warm yellow light, bold flat bands
  on the planet against a dark starry sky.
- Chibi characters with big round heads and tiny chubby bodies; big dark eyes with white
  shine dots, pink blush and small smiles.
- The rocket is big, dominating the hangar, with red details (`#E41824`): nose tip,
  fins and a band near the base. Its body stays pale blue, on a single base block.
- Space full of white four-point sparkles and dots.

[`shared/style/style-frame.png`](../../shared/style/style-frame.png), approved on 2026-12-01,
is the reference for every layer and for the shapes drawn in code. It also sets the scale:
the recruit and Panda are the same height, and the rocket is about three quarters of the
frame's height. Aurora is redrawn in this style, so the planet in
the video is not the app's planet image. The catalyststuff images that set the style are
licensed stock, so they stay out of the repo.

| Element            | Look                                                                                                        | Made with                        |
| ------------------ | ----------------------------------------------------------------------------------------------------------- | -------------------------------- |
| The recruit        | A neutral, backlit silhouette: no face, gender or clothing details, so it matches any avatar.               | Generated layer                  |
| Panda              | The established Panda, without paw pads. Poses: leading the way, presenting the rocket, surprised, sooty and puzzled. Approved in `shared/images/panda/`. | Generated layers, from the story images |
| Faísca             | A spark with two simple eyes and no mouth, living in the rocket's porthole. States: dormant ember with closed eyes, sleepy, wide awake, embarrassed. Her rig and transitions live in `../stardust-faisca-character-test/index.html`, drawn from `shared/images/faisca/faisca-states.png`. | Code (SVG rig)                   |
| Other recruits     | Small groups of silhouettes in the same style as the recruit, kept in the background.                        | Generated layers                 |
| The rocket         | The single StarDust rocket, with an empty porthole for Faísca.                                               | Generated layer, from the rocket art |
| Shipyard and hangar | One consistent style across the exterior and the interior.                                                  | Generated layers                 |

Our recruit stands out from the others by arriving with Panda, through the lit door, at
the center of the frame.

## Beats

| #   | Time        | Picture                                                                                                                                                                                                                 | Sound                                      |
| --- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| 1   | 0.0–5.0 s   | **The shipyard.** Aurora below; the academy's orbital shipyard around it, with rockets docked along the ring and beacons blinking. Shuttles arrive carrying recruits. The camera drifts and pushes toward one hangar.     | Music fades in; a soft shuttle whoosh.     |
| 2   | 5.0–7.0 s   | **Into the hangar.** The push continues through the hangar's window and dissolves into the interior.                                                                                                                      | Music.                                     |
| 3   | 7.0–12.0 s  | **The dormant rocket.** The rocket sits dark, dust drifting in the light shafts. In the porthole, Faísca is a dim ember with closed eyes. Groups of recruits walk past; one taps the hull. Nothing happens. The light shafts shift, showing time passing. | Distant footsteps; a hollow tap.           |
| 4   | 12.0–16.0 s | **The arrival.** The hangar door slides open and light spills in. Panda walks in leading the recruit and presents the rocket with a sweeping gesture. The recruit stops in front of it.                                  | Door slide; footsteps.                     |
| 5   | 16.0–19.0 s | **Faísca wakes up.** The ember flickers. Her eyes open sleepily, then go wide, and she flares bright, lighting the porthole. Panda freezes mid-gesture, surprised.                                                        | Rising chirp and chime.                    |
| 6   | 19.0–23.0 s | **All at once.** In her hurry, Faísca switches on everything together: the rocket's lights pop on in a fast chain, the landing lights flare, and the engine coughs a puff of smoke over Panda. The smoke clears on a sooty Panda. Faísca blinks, embarrassed, and dims a little. | Rapid switch clicks; engine cough.         |
| 7   | 23.0–27.5 s | **The question.** Panda looks from the rocket to the recruit and back. A "?" pops up over his head. Faísca peeks at the recruit, glowing eagerly.                                                                         | A light "?" pop; music brightens.          |
| 8   | 27.5–30.0 s | **Out.** Hold on the three of them, then fade to black.                                                                                                                                                                   | Music resolves and fades out.              |

## Production

1. Generate a single style frame (the hangar interior with the rocket, Panda and the
   recruit) for approval before anything else. **Done:** the style frame, Panda's four
   poses and Faísca's rig are approved.
2. Generate the layers listed under "Cast and look", each on a transparent background, in
   the approved style. Check every layer's alpha channel. Moving parts (door panels,
   shuttles, Panda's poses, recruit groups) are separate layers. **Done:** the layers
   listed under "Layers" below are approved.
3. Get the art approved, then rebuild `index.html` around the beats above. Faísca, the
   lights, glows, beacons, smoke, dust and the "?" are drawn in code. **Done:** see "Build"
   below; the preview was approved on 2026-12-02.
4. Extend `scripts/generate-stardust-planet-aurora-opening-audio.sh` to the 30 s cut and the sound effects above.
   Everything stays synthesized; there is no narration. **Done:** the music runs the full
   30 s and brightens at the question. Each sound effect in the table is its own file
   (shuttle whoosh, push into the hangar, distant and near footsteps, hull tap, door,
   wake chirp, switch clicks, engine cough, "?" blips), placed at its beat in `index.html`.
   The noise is seeded, so the script writes identical files on every run.
5. Check with `check:project`, review snapshots of each beat, render locally, and review
   the render with the sound off. **Done:** the render (`renders/`, ignored by Git) reads
   without sound, and `hyperframes audio` measures -19.6 LUFS with a -2.6 dBTP true peak,
   its hits on the hull taps and the footsteps.

### Build

`index.html` holds the audio and mounts two scenes: `compositions/shipyard.html` (0–7 s,
beats 1–2) and `compositions/hangar.html` (6–30 s, beats 2–8).

- The push into the shipyard ends inside the central hangar's lit opening. Its yellow fills
  the frame, and the hangar scene starts from that yellow.
- The camera pushes in on Faísca's porthole while she wakes (16–18 s), then pulls back to
  show Panda's surprise.
- The door panels slide apart inside the doorway, in perspective. While the door is shut, a
  patch of floor color hides the door light baked into the hangar plate.
- The rocket's lights, the landing lights, the porthole glows, the smoke and the "?" are
  drawn in code. The landing lights and glows blend as light, so they brighten the dark
  window instead of muddying it.

### Layers

Generated with Codex from the style frame and approved on 2026-12-01. Every layer except
the hangar was generated on flat green and keyed to transparency (Aurora on magenta, since
she is green). Each one was checked: its corners are fully transparent and no key color is
left on its edges.

| Layer            | File                                                                 | Beats | Notes                                                                                                                                     |
| ---------------- | -------------------------------------------------------------------- | ----- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Shipyard station | `assets/images/shipyard-station.png`                                 | 1–2   | The ring with five hangars and docked rockets. The push goes into the central hangar's lit window. The sky and stars are drawn in code. |
| Aurora           | `assets/images/aurora-planet.png`                                    | 1     | Below the station.                                                                                                                        |
| Shuttle          | `assets/images/shuttle.png`                                          | 1     | Flies to the right, with passengers in its windows; its flame flickers in code.                                                          |
| Hangar           | `assets/images/hangar.png`                                           | 2–8   | Opaque plate: the empty room with Aurora in the window and the lit doorway on the left. The rocket stands in the empty right third.      |
| Door panels      | `assets/images/door-left.png`, `door-right.png`                      | 4     | The doorway is on the side wall, in perspective, so the panels are fitted to it and clipped to it as they slide apart.                   |
| Rocket           | `shared/images/rocket/rocket.png`                                    | 3–8   | Its portholes are empty dark glass, for Faísca and the lights drawn in code.                                                              |
| The recruit      | `shared/images/recruit/recruit-walking.png`, `recruit-standing.png`  | 4–8   | Walks in, then stands facing the rocket, seen from behind.                                                                                |
| Other recruits   | `assets/images/recruits-walking.png`, `recruit-tapping.png`          | 3     | Lighter plum than our recruit, so they read as background.                                                                                |

Panda's sooty pose also scratches his head, so it covers the puzzled moment in beat 7.
Codex outputs 1672×941 for 16:9, so the backgrounds are scaled about 1.15× to fill
1920×1080, and the shipyard's push-in enlarges them further. If the push looks soft, the
central hangar gets its own close-up layer.

## Decisions

| #   | Decision                                                                                                                                                        | Discarded                                                         |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Q1  | The recruit is a neutral, backlit silhouette, so it doesn't contradict the avatar each student picks.                                                          | First-person camera; a fixed recruit character.                   |
| Q2  | Panda leads the recruit in and reacts with surprise when Faísca wakes, which shows that the wake-up is unusual.                                                | No Panda; Panda only in a closing close-up.                       |
| Q3  | The question comes from a contrast: Faísca stays dark while other recruits pass and lights up only for this one. A short "?" closes it.                         | The "?" icon alone; the contrast with no symbol.                  |
| Q4  | Faísca is a spark with two simple eyes and no mouth, living in the porthole.                                                                                     | Pure light with no face; a fuller character with a body.          |
| Q5  | Scenes and characters are generated with an image model (agy, then Codex) in one style, as transparent layers; Faísca and the lights stay in code. The art is approved before animation. This replaces the earlier choice to reuse existing StarDust art only. | Everything drawn in code; generated characters over code scenes.  |
| Q6  | The video opens on the orbital shipyard, which also introduces the recruits used in the contrast.                                                               | Planet and beacons only; opening inside the hangar.               |
| Q7  | Faísca's impulsive moment: she switches everything on at once and the engine coughs smoke over Panda.                                                           | No gag; a takeoff attempt, which would show Aurora's final challenge early. |
| Q8  | About 30 s, so each beat can be read without text.                                                                                                              | About 20 s; about 45 s.                                           |
| Q9  | Panda poses the "?", since he knows the academy and his puzzlement is the student's question.                                                                   | Faísca poses it; both share it.                                   |

After the interview, the user set the style: catalyststuff's cartoon vector look,
described above and shared by all eleven videos. It replaces the first style frame, which
followed the planet art's soft cel shading.

Earlier decisions that still apply: Aurora is produced first and its style approved
before the other ten videos; the audio is music and sound effects only.

Accepted assumptions:

- The storyboard lives next to the composition and is written in English, like the rest
  of the package's documentation. The other videos follow the same pattern.
- The other recruits are silhouettes in the recruit's style, so none of them suggests a
  specific avatar.

## Open items

- **Panda's source.** The approved poses in `shared/images/panda/` were generated from
  the story's Panda images (production CDN, `images/story/panda-*.jpg`; the base URL is
  `NEXT_PUBLIC_CDN_URL` in `apps/web/.env.testing`), with the paw pads removed.
- **Faísca beyond this video.** Her look here will be reused in the other videos and is a
  candidate for her avatar in the stories' hint blocks. Adopting it as that avatar is a
  separate product decision. Her rig is copied into `compositions/hangar.html` from
  `stardust-faisca-character-test`. Move it into `shared/`, so it has one source, before
  building the next video that uses her; no second video may copy it again. The copies'
  ids (`fz-glow-fill`, `fz-window`, `fz-body-clip`) don't clash today, because the two
  projects never share a document.
- **No rule covers video production.** The rule router has no entry for
  `packages/motion-studio`; this storyboard follows the PRDs directly.
