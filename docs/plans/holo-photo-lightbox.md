# Plan: Single holographic photo card in the lightbox

Replace the two-card stack (photo front / note behind, flick to swap) in the
Photos lightbox with **one glossy polaroid** that tilts in 3D (mouse hover /
device tilt / touch drag), shimmers while tilting, and **flips on tap/click**
to reveal the note on its back. Everything else (open/close fly animation,
chrome intro, swipe + arrow-key nav, Esc to close, slide transition between
photos, reduced motion) stays as is.

Files: `app/components/PhotoGlobe/Postcard.tsx` (main work),
`photoGlobeMotion.defaults.ts` (new tunables), `PhotoGlobeOverlay.tsx` (small
prop/permission wiring), `DECISIONS.md` (log the decision).

## Reference (iskra.graphics holographic ticket video)
- The tilt is **subtle**, a few degrees (~8–10°) on both axes. The card reads
  as a thick physical object with a soft drop shadow, not a wobbly UI card.
- The rainbow foil is a **diagonal, multi-band spectrum** (pink → orange →
  cyan → violet) that slides and re-tints with tilt. The brightest streaks
  sit near the light-facing edge and fade elsewhere.
- Both sides have a **paper/print texture** (fine grain, slight crumple).
- The **back is matte white paper**. Only a small inset holo patch on it
  shimmers, while the rest stays flat.
- Flip = a full 3D Y-axis turn with a little perspective stretch.
- (The rip-along-the-perforation interaction in the video is out of scope.)

## Assumptions (defaults — say the word to change any)
1. **Shimmer = rainbow holo foil + white glare.** An iridescent band
   (`color-dodge`/`overlay` linear gradient) slides across with tilt, plus a
   radial specular hotspot that follows the "light". The intensity scales with
   how far the card is tilted, so it's quiet at rest and pops when tilted.
2. **iOS gyro permission is requested on the first tap** (that tap also
   flips). If it's denied or unavailable, tilt falls back to hover/drag. Android
   and desktop need no prompt.
3. **Drag:** horizontal swipe still navigates. Smaller drags tilt the card
   like the gyro does. Flick-to-swap is removed. Tap/click flips.
4. **Back = the current NoteFace** (Caveat note + signature) on matte paper
   with grain, plus one **small holo stamp/sticker** (e.g. a date or location
   stamp) that shimmers with tilt, like the inset patch on the ticket's back.

## Steps

### 1. Restructure the card into a flipper
- Replace the `photo`/`note` shells with a single shell:
  `shell (translate/slide) → tilt layer (rotateX/rotateY, preserve-3d) →
  flipper (rotateY 0 | 180deg, preserve-3d) → [front face, back face]`.
- Both faces: `backface-visibility: hidden`. The back face is pre-rotated
  `rotateY(180deg)`.
- Remove the `frontCard` state, the swap springs, the noteSpread intro and
  the `BACK` pose. Add `flipped: boolean` (reset to false on photo change and
  on close).
- The flip animates with a spring (rotateY), with a small lift (scale ~1.04 +
  deeper shadow at 90°) and a slight X overshoot so it reads physical. Flip
  axis follows tap side: tapping the right half flips leftward, and vice
  versa.
- `OutgoingStack` turns into an outgoing single card. It renders whichever
  face was showing so a nav slide doesn't snap.

### 2. Tilt input (one source of truth)
- New hook `useCardTilt(ref, { enabled })` returns `{rx, ry, px, py}` (tilt
  in degrees + pointer position 0–1 for the glare), smoothed with a
  critically damped spring in a RAF and written to **CSS variables** on the
  element, not React state, so it stays at 60fps with no re-renders.
- Sources, by priority:
  - **Pointer hover** (fine pointers): position over the card → ±max tilt.
    On leave, ease back to 0.
  - **Touch drag** (below the nav threshold): same mapping as hover.
  - **Device orientation:** use `beta`/`gamma` relative to a baseline taken
    when the lightbox opens (so whatever angle you hold the phone at is
    "flat"), clamp, and low-pass filter.
- While flipped, mirror `ry` so tilting still feels right on the back.
- Max tilt ~9° (tunable, matching the reference). Reduced motion: no tilt, no shimmer animation,
  and the flip becomes a crossfade.

### 3. Glossy photo paper + holo shimmer (front face)
Overlay layers inside the front face, `pointer-events: none`, driven by CSS
vars `--px --py --tilt` (tilt magnitude 0–1):
- **Gloss:** a faint fixed top-left → bottom-right linear sheen (photo
  paper clear coat), always on at low opacity.
- **Glare:** `radial-gradient(circle at var(--px) var(--py),
  rgba(255,255,255,.55), transparent 45%)`, `mix-blend-mode: soft-light/overlay`,
  opacity ∝ `--tilt`.
- **Holo foil:** a repeating rainbow `linear-gradient(115deg, …)`, with
  `background-size: 300%` and `background-position` driven by `--px/--py`,
  blend `color-dodge`, low opacity (~0.25 × `--tilt`). Masked mostly to the
  white polaroid border so the photo isn't washed out, with a lighter pass
  over the image.
- Keep the existing `PaperGrain` under the overlays for texture.
- Dynamic shadow: offset opposite to the tilt (`--rx/--ry`) for depth.

### 4. Interactions wiring
- `onClick`: if `suppressClick` (after a swipe/drag) do nothing; otherwise
  `flip()`. On the first tap on iOS, also call
  `DeviceOrientationEvent.requestPermission()`.
- Keyboard: `Enter`/`Space` on the focused card flips (`role="button"`,
  `aria-pressed`, a label like "Flip photo to read note"). Arrows and Esc are
  unchanged in the overlay.
- Pointer up keeps the existing nav threshold logic; drop the flick/swap
  branch.

### 5. Open/close compatibility
- The fly layer still lands on the front image rect (`getImageRectFromCardRect`
  is unchanged), so the open/close choreography doesn't change.
- On close: if `flipped`, flip back to the front quickly (~180ms) before
  `closing-chrome`, so the fly-back photo matches. Also zero the tilt before
  the fly.
- Remove the `lightboxNoteSpread` and `postcardStack` defaults. Add
  `holoCard: { tiltMax, tiltSpring, flipStiffness, flipDamping, glareOpacity,
  foilOpacity, gyroRange }`.

### 6. Verify
- `yarn build` + typecheck/lint.
- Playwright: open the photos page, open the lightbox, and take screenshots
  at rest, while hover-tilted (mouse at corners), mid-flip and flipped. Check
  swipe nav, arrows, Esc close while flipped, and reduced-motion emulation.
  Emulate an iPhone for the tap → flip path (gyro itself can only be tested
  on a real phone, so Rome checks on-device).
- Log the change in `DECISIONS.md`, then commit and push to `v3-minimal`.
