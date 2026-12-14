---
prd: documentation/prds/lesson/lesson-page-prd.md
prd_last_updated_at: 2026-11-14
reviewed_at: 2026-12-14
doop_updated_at: 2026-12-14T15:38:35.259Z
verdict: pass
frames:
  - page: Desktop
    frame: Lição / História / Leitura sem destaque / Desktop
    updated_at: 2026-12-14T15:32:12.912Z
  - page: Desktop
    frame: Lição / História / Leitura com destaque / Desktop
    updated_at: 2026-12-14T15:32:13.351Z
  - page: Desktop
    frame: Lição / História / Leitura após destaque / Desktop
    updated_at: 2026-12-14T15:38:18.660Z
  - page: Desktop
    frame: Lição / História / Questão / sem seleção / Desktop
    updated_at: 2026-12-14T15:37:25.872Z
  - page: Desktop
    frame: Lição / História / Questão / alternativa selecionada / Desktop
    updated_at: 2026-12-14T15:37:25.474Z
  - page: Desktop
    frame: Lição / História / Questão / resposta incorreta / Desktop
    updated_at: 2026-12-14T15:37:26.318Z
  - page: Desktop
    frame: Lição / História / Questão / nova tentativa / Desktop
    updated_at: 2026-12-14T15:37:26.746Z
  - page: Desktop
    frame: Lição / História / Questão / resposta correta / Desktop
    updated_at: 2026-12-14T15:37:27.174Z
  - page: Desktop
    frame: Lição / História / Questão / consulta no histórico / Desktop
    updated_at: 2026-12-14T15:37:29.692Z
  - page: Desktop
    frame: Lição / História / Diálogo de energia esgotada / Desktop
    updated_at: 2026-12-14T15:32:16.249Z
  - page: Mobile
    frame: Lição / História / Leitura sem destaque / Mobile
    updated_at: 2026-12-14T15:31:56.136Z
  - page: Mobile
    frame: Lição / História / Leitura com destaque / Mobile
    updated_at: 2026-12-14T15:37:49.845Z
  - page: Mobile
    frame: Lição / História / Leitura após destaque / Mobile
    updated_at: 2026-12-14T15:38:34.838Z
  - page: Mobile
    frame: Lição / História / Questão / sem seleção / Mobile
    updated_at: 2026-12-14T15:37:27.609Z
  - page: Mobile
    frame: Lição / História / Questão / alternativa selecionada / Mobile
    updated_at: 2026-12-14T15:37:28.037Z
  - page: Mobile
    frame: Lição / História / Questão / resposta incorreta / Mobile
    updated_at: 2026-12-14T15:37:28.496Z
  - page: Mobile
    frame: Lição / História / Questão / nova tentativa / Mobile
    updated_at: 2026-12-14T15:37:28.905Z
  - page: Mobile
    frame: Lição / História / Questão / resposta correta / Mobile
    updated_at: 2026-12-14T15:37:29.301Z
  - page: Mobile
    frame: Lição / História / Questão / consulta no histórico / Mobile
    updated_at: 2026-12-14T15:38:35.259Z
---

# Design review: Página de Lição — Histórias interativas

## Scope

- Requirements RP-01, RP-02, RP-04, RP-05, RP-06, RP-07, RP-08 and RP-09, and journeys JN-01 to JN-06, as delivered by issue #720 ("Histórias interativas com sequência única e tentativa na conta").
- Frames: the `Lição · História` section on the Desktop and Mobile pages, covering reading without a highlight, reading with a highlight, the highlight joined to the history, the six steps of an integrated question, and the energy-depleted dialog (desktop only, since dialogs have no mobile version).
- Out of scope: audio controls (RP-13), block programming, code-writing and code-example activities, the Lottie visual blocks of #614, and the result and reward flow after the story. The `Lição / Desktop / …` frames for those features were not reviewed and keep their old names.
- Components changed for this review: `LessonHeader`, `LessonFooter` and `FeedbackFooter` gained a `size: desktop|mobile` prop, with `desktop` as the default. The desktop frames that use them were captured again and their look is unchanged.
- In-scope desktop frames were renamed to the `<Módulo> / <Página> / <Componente> / <Estado> / <Viewport>` pattern. The old static-image `Lição / Desktop / Leitura` frame was redrawn as `Lição / História / Leitura sem destaque / Desktop`, because a static image in reading contradicts RP-02.
- Round 1 of the review returned three blocking findings, all fixed; round 2 passed. The `impeccable` skill was not installed in the workspace (`install-skills.mjs` fails on the frozen lockfile), so the Reviewer's critique used Nielsen's heuristics instead of the impeccable rubric.

## Resolved findings

- The question screens had no statement above the activity (RP-04, JN-02 step 1) → the StoryBlock above the activity now carries the statement ("… O que será exibido no console?") in all 12 question frames.
- The approved answer was missing from the mobile history after the question (RP-04, JN-02 step 5) → `StudentAnswer` added to `Leitura com destaque / Mobile`.
- No frame showed the highlight leaving and joining the history (RP-09 rule 2, JN-03 step 4) → added `Leitura após destaque / Desktop` and `/ Mobile`.
- The Desktop selected state picked a different alternative from the one later rejected → `alternativa selecionada / Desktop` now selects "7512.5".
- The highlight in `consulta no histórico / Desktop` was labelled as an image → relabelled as a Lottie (RP-02).
- The two `consulta no histórico` frames showed different highlight states → the Mobile frame now has the same sticky highlight as Desktop.
- The rejected alternative's hint (`ChoiceOption`, fixed height of 40 px) broke at 358 px → the mobile frames reflow it with a frame-level override (status on its own line, hint text below the author). The library component was not changed.

## Decisions

- The "Abrir anotações" header button is owned by `documentation/prds/profile/user-notes-prd.md`; it is kept.
- The mobile header hides the "Energia" label visually but keeps it as the energy's accessible name, and hides the planet and the `N de 30` count to fit 390 px; the progress bar remains. Kept, because the bolt icon and the value are the energy's own name and icon on mobile (RP-05).
- On mobile, the star heading (`PageHeading`) appears only on `Leitura sem destaque` and scrolls with the history. The question, highlight and after-highlight frames leave it out to save height. Kept; the header still identifies the lesson.
- The `StudentAnswer` card repeats the whole question (statement, toolbar, all alternatives) instead of only the student's chosen line (weak, RP-04) → kept for this delivery; reshaping the component is left to a later design task, and the Spec must not add to it.
- `consulta no histórico / Desktop` is close to `Leitura com destaque / Desktop`: scrolling back is not drawn as a distinct visual state. Kept; the frame's purpose is the answered question staying in the history.
- `FeedbackFooter` covers the bottom of the content in `resposta correta`; the stage scrolls under it. Kept.
- Nested code inside `StudentAnswer` on mobile scrolls horizontally instead of wrapping. Kept; code is never wrapped.
- Existing design-system debt, not changed here: the energy-depleted dialog is hand-built (440 px, 12 px radius) rather than an `AlertDialog`; the `CodeSnippet` toolbar uses four filled 24 px buttons; the desktop header icon buttons are 32 px; story body text is 14 px; the audio button icon reads as brightness. Each needs its own design change to library components, which this task was not authorized to make.
- Placeholder imagery (avatars, Lottie boxes) is a stand-in; the real visuals come with #614.
- States deliberately without a frame: entry and layout-change animations (RP-01, RP-09; not drawable statically); the last unit of energy (same header with value 1); a resumed story (RP-08, JN-04; identical to reading at the saved block); and 100% progress before forwarding to the result (RP-06, JN-06; the result belongs to the existing `Resultado` frames).
