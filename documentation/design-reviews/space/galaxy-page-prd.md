---
prd: documentation/prds/space/galaxy-page-prd.md
prd_last_updated_at: 2026-12-02
reviewed_at: 2026-12-02
doop_updated_at: 2026-12-02T18:43:43.562Z
verdict: pass
frames:
  - page: Desktop
    frame: Espaço / Galáxia / Diálogo de vídeo de apresentação / Desktop
    updated_at: 2026-12-02T16:53:09.867Z
  - page: Desktop
    frame: Espaço / Galáxia / Diálogo de vídeo de apresentação / carregando / Desktop
    updated_at: 2026-12-02T17:00:09.679Z
  - page: Desktop
    frame: Espaço / Galáxia / Diálogo de vídeo de apresentação / falha ao carregar / Desktop
    updated_at: 2026-12-02T16:53:13.100Z
  - page: Desktop
    frame: Espaço / Galáxia / Diálogo de vídeo de apresentação / sem som / Desktop
    updated_at: 2026-12-02T16:53:10.718Z
  - page: Desktop
    frame: Espaço / Galáxia / Diálogo de vídeo de apresentação / movimento reduzido / Desktop
    updated_at: 2026-12-02T16:53:11.401Z
  - page: Desktop
    frame: Espaço / Galáxia / Diálogo de vídeo de apresentação / vídeo concluído / Desktop
    updated_at: 2026-12-02T17:00:08.923Z
  - page: Desktop
    frame: Espaço / Galáxia / Diálogo de vídeo de encerramento / Desktop
    updated_at: 2026-12-02T16:53:12.429Z
  - page: Desktop
    frame: Espaço / Galáxia / Diálogo de vídeo de encerramento / falha ao carregar / Desktop
    updated_at: 2026-12-02T16:53:13.882Z
  - page: Desktop
    frame: Espaço / Galáxia / Desktop
    updated_at: 2026-11-21T17:10:27.904Z
  - page: Desktop
    frame: Espaço / Galáxia / planeta liberado / Desktop
    updated_at: 2026-11-21T17:10:56.694Z
  - page: Desktop
    frame: Espaço / Galáxia / planeta aberto / Desktop
    updated_at: 2026-11-21T17:11:42.041Z
  - page: Desktop
    frame: Espaço / Galáxia / FAB de retorno / Desktop
    updated_at: 2026-11-21T17:10:58.185Z
  - page: Mobile
    frame: Espaço / Galáxia / Diálogo de vídeo de apresentação / Mobile
    updated_at: 2026-12-02T17:00:44.551Z
  - page: Mobile
    frame: Espaço / Galáxia / Mobile
    updated_at: 2026-12-02T18:43:43.562Z
  - page: Mobile
    frame: Espaço / Galáxia / planeta liberado / Mobile
    updated_at: 2026-11-21T19:32:49.901Z
  - page: Mobile
    frame: Espaço / Galáxia / planeta bloqueado / Mobile
    updated_at: 2026-11-21T19:33:46.787Z
  - page: Mobile
    frame: Espaço / Galáxia / planeta aberto / Mobile
    updated_at: 2026-12-02T18:43:37.232Z
  - page: Mobile
    frame: Espaço / Galáxia / FAB de retorno / Mobile
    updated_at: 2026-11-21T19:33:47.466Z
---

# Design review: Trilha e Galáxia

## Scope

Requirements RP-10 (planet dialog, presentation video and "Rever vídeo") and RP-11 (closing
video), with RP-05 and RP-07 as support, and journeys JN-08, JN-09 and JN-07, in the Doop
section `Galáxia · Trilha` (and `Galáxia · Trilha (mobile)`). Issue
[#681](https://github.com/JohnPetros/stardust/issues/681).

- Presentation video dialog, Desktop: default (playing), `carregando`, `falha ao carregar`,
  `sem som`, `movimento reduzido` and `vídeo concluído`.
- Closing video dialog, Desktop: default and `falha ao carregar`.
- Presentation video dialog, Mobile: the single dialog sample that proves the dialog fits the
  mobile width.
- The "Rever vídeo" action on an opened planet: the map frames that use `PlanetHeader`
  (Desktop) and `MapPlanet` (Mobile), including the `planeta liberado`, `planeta bloqueado` and
  `FAB de retorno` frames, re-checked for regressions in the ready and locked plates.

The Desktop dialogs are instances of the `VideoDialog` component (rev 6). The map plates are
`PlanetHeader` (rev 2) and `MapPlanet` (rev 6). Component changes do not move a frame's
`updatedAt`, so the values above predate some component revisions; they are the current values
from `get_frame`.

## Resolved findings

- Dialog buttons were 40 px and the player controls 32 × 32, below the 44 px rule of
  `design.md` → `VideoDialog` uses `--spacing-control-height` for every control; frames resized
  to 615 px (555 px for the failure states).
- The end of the presentation video had no state → `state=ended` and the frame
  `vídeo concluído / Desktop`: last frame, "Assistir de novo" and a footer "Fechar" built into
  the component.
- Video loading was not drawn → `state=loading` and the frame `carregando / Desktop`: spinner
  and "Carregando vídeo…", play and track disabled, times hidden, skip and close active.
- Mobile dialog: "Pular vídeo" measured 41 px and the video area shrank to 160 px → children no
  longer shrink (frame 453 px tall), button 44 px, video 174 px; type aligned to the component
  (18/12 px tokens).
- Copy said "As estrelas … já estão liberadas", contradicting RP-10 (only the first star is
  released) and the locked stars on the map → "A primeira estrela de Trívia já está
  disponível." and "O planeta continua aberto e a primeira estrela, disponível.". The PRD
  wording was aligned with the user's approval ("primeira estrela" in §1, RP-10, JN-08 and the
  discarded-alternatives table; `last_updated_at` 2026-12-02).
- Muted state was shown only by the speaker glyph → a "Som desligado" label on the video in
  `state=muted`.
- Reduced motion showed 27 % progress at 0:00 → empty track in `state=reduced`.
- "Rever vídeo" mixed state and action ("Aberto · Rever vídeo") and was a nested bordered
  button on Mobile → "✓ Aberto ·" moved into the plate's meta line; "Rever vídeo" is a
  borderless cue in the action colour, so the plate (Desktop) or card (Mobile) is the single
  control on both viewports (RP-10, RP-05, RP-07). Ready and locked plates unchanged.
- Closing failure had two equal-weight actions → "Ir para os agradecimentos" is the primary
  (action) button in the closing failure; "Tentar novamente" stays secondary.
- `VideoDialog` used literal sizes, fixed overlay offsets and a 1.5:1 progress track → font,
  weight, leading, spacing and radius tokens; overlays flex-centred; track on `--color-border`
  (about 3.3:1 against the surface).

## Decisions

- Closing video dialog → shown on the ending page (`/lesson/ending`) before the thanks. Its X
  and Escape close the video and reveal the thanks, the same destination as "Pular para os
  agradecimentos". When the closing video ends, the student moves on to the thanks (no frame;
  it is a navigation).
- Presentation video ended → the dialog stays open on the last frame with "Assistir de novo"
  and "Fechar"; it does not close by itself.
- Footer note ("A primeira estrela … já está disponível") → shown only when the planet is
  opened for the first time; when the student rewatches the video (JN-09), the footer shows
  only the action. No separate frame.
- Closing video frames keep the names `Espaço / Galáxia / Diálogo de vídeo de encerramento /
…` although the dialog lives on the Lição ending page → RP-11 belongs to this PRD, every
  video frame stays in one section, and issue #681 already references these names.
- Mobile dialog drawn as inline HTML instead of a `VideoDialog` instance → kept as known debt;
  it matches the component's sizes, colours and copy. The other dialog states and the closing
  dialog follow it on Mobile, as `design.md` and `doop.md` define.
- Planet artwork in the dialog header is a placeholder circle → kept. The image comes from the
  catalog and is the same planet image the map uses (also a placeholder in the map frames).
- Closing dialog `sem som`, `movimento reduzido`, `carregando` and `vídeo concluído` → no
  frames; they reuse the `VideoDialog` states with `header=plain`.
- "Som desligado" label at the top-left of the video → kept; the Spec checks that it does not
  cover text embedded in the real videos (RP-10 puts needed text inside the animation).
- Duplicate play/replay controls in the reduced-motion and ended states (centred button and
  control-bar button) → kept for visibility; the Spec decides their tab order.
- Remaining debt, not blocking: `VideoDialog` title line height is a literal (`1.222`, no
  token); `.vd-btn`/`.vd-replay` redraw a secondary button instead of nesting `Button`, because
  a nested component cannot receive per-instance labels; `PlanetHeader` and `MapPlanet` keep
  pre-existing literal px values; the presentation failure footer label "Fechar" comes from an
  instance override; on Mobile the opened planet's meta line wraps "concluídas" to a second
  line; the locked Mobile card keeps a primary-colour name without a meta lock icon
  (pre-existing; the orb lock and the condition text still convey the lock).
