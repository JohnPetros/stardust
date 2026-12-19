---
prd: documentation/prds/lesson/visual-blocks-prd.md
prd_last_updated_at: 2026-12-16
reviewed_at: 2026-12-16
doop_updated_at: 2026-12-16T16:08:00.074Z
verdict: pass
frames:
  - page: Lição
    frame: Lição / História / Leitura com destaque / Desktop
    updated_at: 2026-12-16T16:02:03.552Z
  - page: Lição
    frame: Lição / História / Leitura com destaque / Mobile
    updated_at: 2026-12-16T16:02:05.585Z
  - page: Lição
    frame: Lição / História / Leitura após destaque / Desktop
    updated_at: 2026-12-16T16:02:06.096Z
  - page: Lição
    frame: Lição / História / Leitura após destaque / Mobile
    updated_at: 2026-12-16T16:02:06.741Z
  - page: Lição
    frame: Lição / História / Leitura com destaque / carregando / Desktop
    updated_at: 2026-12-16T16:02:00.861Z
  - page: Lição
    frame: Lição / História / Leitura com destaque / carregando / Mobile
    updated_at: 2026-12-16T16:01:25.992Z
  - page: Lição
    frame: Lição / História / Leitura com destaque / falha ao carregar / Desktop
    updated_at: 2026-12-16T16:02:01.400Z
  - page: Lição
    frame: Lição / História / Leitura com destaque / falha ao carregar / Mobile
    updated_at: 2026-12-16T16:08:00.074Z
  - page: Lição
    frame: Lição / História / Leitura após destaque / falha ao carregar / Desktop
    updated_at: 2026-12-16T16:02:02.264Z
  - page: Lição
    frame: Lição / História / Leitura após destaque / falha ao carregar / Mobile
    updated_at: 2026-12-16T16:01:55.405Z
---

# Design review: Blocos visuais da história

## Scope

Narrative Lotties only: RP-01 to RP-04, RP-06, RP-07 and the narrative part of RP-08; JN-01, JN-02 and
JN-04 to JN-06.

- **Highlight (RP-02, RP-03, JN-01, JN-02):** `Leitura com destaque`, desktop and mobile.
- **History (RP-04, RP-06, JN-04):** `Leitura após destaque`, desktop and mobile.
- **Loading:** `Leitura com destaque / carregando`, desktop and mobile.
- **Failure (RP-08, JN-06):** `falha ao carregar` in the highlight and in the history, desktop and mobile.

`impeccable` is not installed in this workspace. The critique used `documentation/design.md` and the
`frontend-design` and `accessibility` skills.

## Resolved findings

- A long description did not fit the mobile failure box (`missing`) → the description scrolls inside the
  box, and the title and button never shrink. The mobile highlight failure frame draws this case.
- Nothing showed that the long description scrolls → its bottom edge fades in that frame.
- The desktop highlight ended one line of the story earlier than mobile → both now end on the line that
  introduces the visual.
- The sample description repeated the caption → it now says what happens in the animation.
- Frames 1 to 4 had no page language or image label → added.
- Raw spacing values in the desktop wrappers → replaced by tokens.

## Decisions

- RP-05, JN-03, JN-07, the question part of RP-08 and the sound effect of RP-03 → no frames; they are
  outside this delivery.
- Reduced motion, a Lottie without a caption and loading in the history → no frames. The first uses the
  normal frame with the last picture, the second only drops the caption, and the third is the empty box at
  the history size.
- The mobile highlight failure uses a longer sample description than the other frames → intentional, to
  draw the scrolling text.
- The fade and the keyboard focus apply to every failure box, only while text is cut → defined in the Spec,
  because the other three frames have no cut text.
- No lead-in text before the description and no alert icon → the title already states the failure, and both
  would take space from the description on mobile.
- The outline `Button` is not an implementation target in `documentation/design.md` yet → approved for this
  recovery action; the Spec updates that line.
- The Lottie box and the failure panel are drawn in each frame instead of being a library component →
  deferred, because a new component was not requested. The code uses one widget.
- The caption gap is 12 px in the desktop highlight and 8 px elsewhere, and some raw values remain in the
  history offset and the drawn scrollbar → kept as drawn.
- Two-line options touch their row edges in `StudentAnswer`, and other issues in shared components → they
  predate this change and need their own follow-up.
- The highlight is always on the right on desktop → RP-02 allows alternating sides but does not require it.
- The PRD has no rule for loading → the Spec defines it.
