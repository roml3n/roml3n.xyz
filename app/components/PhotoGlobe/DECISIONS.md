# Decisions

## 2026-12-16

Opening and closing a photo is now one rigid flight of the finished card,
sampled up front into Web Animations keyframes (`PhotoGlobeOverlay`). The
full postcard is laid out at its final size from the first frame; one
transform carries it from the globe card's exact spot and 3D angle to the
centre (position/size on a spring with slight overshoot, angle on a looser
spring that swings through flat and wobbles to rest, a small arc and lean
on the way). The photo rides on top as a cover whose box morphs from the
globe card's portrait shape to the print's window, counter-scaled so the
image never stretches; the polaroid frame fades in around it. Close runs
the same machinery in reverse, from wherever the card is (including
mid-flight), to the re-measured globe slot. The old phases (fly image,
padding/caption intro, peel) are gone.

Reason:
The old open drove a 0.1s fly and a 0.8s frame/caption intro through React
state every frame, re-rendering and re-laying-out the whole postcard (SVG
grain, gloss, wear) each frame, and swapped from the fly image to the
card's photo mid-way. In dev it drew 11 frames in 1.4s with seven 90–300ms
main-thread stalls. Now the main thread only pays the one-off mount, and
the flight itself runs on the compositor, so it can't skip while the card
mounts or the photo decodes.

## 2026-12-02

The globe no longer re-renders through React while it spins.
`useGlobeRotation` takes an `onFrame` callback instead of bumping a `tick`
state, and `PhotoGlobe` writes each card's pose straight to the DOM from it
(`globePose.ts` holds the math). `GlobeCard` is memoized and renders once;
React only re-renders cards when selection changes.

Reason:
Every animation frame was reconciling ~70 cards (each with a framer-motion
wrapper and a `next/image`), re-sorting them (which moved DOM nodes) and
rewriting `zIndex`. Measured in a production build at 4x CPU throttle the
globe ran at ~11fps with 2.8s of script per 6s; after, script time fell
~10x and frame pacing is limited only by the compositor.

---

Each card's pose is one transform on the button
(`translate3d … scale … rotateY … rotateX`) instead of three nested
`preserve-3d` wrappers, and cards stay in fixed DOM order with no `zIndex`.

Reason:
The nested transforms compose to the same matrix, so this is the same
picture with a third of the 3D layers. Inside one `preserve-3d` scene the
browser depth-sorts cards itself; the manual sort and `zIndex` didn't change
the output (checked against a pixel reference) but cost style and layer work
every frame. This supersedes "stable depth sorting" below.

---

The depth-based card shadow is quantized into 12 steps and only written when
a card crosses a step. Card hover is CSS (`.globe-card` in `globals.css`,
driven by `--globe-card-hover-*` vars from the motion config) instead of a
framer-motion `whileHover` on every card. Clickability is a
`data-clickable` attribute the loop toggles only when it flips.

Reason:
A box-shadow that changes forces a repaint, so a per-frame shadow on every
card repainted the whole globe each frame. Steps are 0.007 opacity apart,
below what's visible.

---

The lightbox backdrop keeps `backdrop-filter: blur(8px)` fixed and animates
only opacity, instead of animating the blur radius from 0 to 8px.

Reason:
Animating the radius re-blurs the full viewport at a new size every frame,
one of the most expensive things a browser can animate. Fading a fixed blur
is compositor-only and reads the same at this radius and duration.

## 2026-07-23

Photo cycling (overlay arrows + arrow keys) reuses the paused globe's RAF
loop for the "focus nudge": `useGlobeRotation` takes an optional
`focus: GlobeRotation | null` and, while paused, eases rotation toward it
(shortest-path on Y, factor 0.08) instead of staying frozen. The target is
the selected photo's layout `latitude`/`longitude` converted to degrees —
rotating Y to the point's longitude and X to its latitude centers that
card front-of-globe, so the close animation returns the card to a
center-front slot.

Reason:
The loop already ticks while paused (per the 2026-07-21 decision), so the
nudge needs no second RAF or unpause; rerenders only happen while the
delta is above threshold, preserving the render-storm fix.

---

The postcard slide transition is a self-contained RAF in `Postcard` (600ms)
modeled as two rigid carousel tracks — one for front-layer cards
(easeOutQuart) and one for back-layer cards (easeOutCubic, same
destination). On each track the incoming stack rides exactly one slot
behind the outgoing stack, so each pair glides in lockstep and the
incoming card reads as pushing the outgoing one out (the "repelling
magnets" brief). The slot width is computed per slide from the live
viewport — (innerWidth / stage scale + CARD_W) / 2 + 48 — so cards start
and end fully offscreen rather than stopping at a fixed 1.2 x CARD_W
offset that left them visible when they unmounted. The slide starts in a
`useLayoutEffect` (pre-paint); interrupts continue from the in-flight
stack's current track position (the slide's own `slot` is stored in state
for this); both swap springs hard-reset on photo change. Blur is uniform
CSS `blur()` from measured per-frame track speed, capped 14px.

Reason:
Jitter sources removed one by one: a plain `useEffect` started the slide
post-paint (one-frame centered flash of the new card); swap springs kept
settling underneath the slide; mid-slide navigation restarted from
scratch; and the fixed slot width made the outgoing card decelerate to a
stop while still on screen, then vanish on unmount. Parallax via a slower
easing on the back track (instead of a 0.55x travel fraction) keeps the
back card trailing visibly while still exiting the frame — a travel
fraction can never leave the viewport if the front's travel just reaches
it. Ease-out matches swipe/scroll physics. Uniform blur over an SVG
horizontal filter is for compositing cost and Safari reliability.


`useGlobeRotation` takes a `paused` argument; its RAF loop keeps ticking but
skips rotation math and the `rerender()` call entirely while paused, and
`PhotoGlobe.tsx` passes `selectedPhoto !== null` (true for the whole open +
closing lifetime of the overlay).

Reason:
The idle/drag loop forced a re-render of `PhotoGlobe` — and all ~124
`GlobeCard` children — on every animation frame regardless of whether the
overlay was open. That constant main-thread reconciliation work was
competing with the FLIP overlay's transform/blur animation and was the
actual source of the reported choppiness, since the globe is fully hidden
behind the overlay backdrop anyway during that time. Leaving the RAF
scheduling itself running (rather than tearing the effect down) keeps
rotation resuming exactly where it left off with no restart seam.

---

`PhotoGlobeOverlay`'s backdrop blur/opacity transition and the FLIP
transform transition both moved from 0.45s to 0.5s duration, and the
backdrop layer now sets `willChange: "backdrop-filter, opacity"`.

Reason:
Requested duration increase, plus giving the browser an explicit
compositing hint for the backdrop-filter animation reduces its per-frame
cost now that it's no longer competing with the globe's render storm.

## 2026-07-17 (5)

The two pole-tier rings (`rowsFromPole <= 1`) compute their own
independently, exactly-evenly-spaced longitude angles
(`(index / keepCount) * 2π`) instead of snapping onto the shared
14-column base grid used by every other ring.

Reason:
An intermediate fix (picking evenly-spaced columns to *keep* from the
shared grid, rather than evenly-spaced columns to *skip*) still snapped
survivors to the base grid's discrete slots. Since 14 doesn't divide
evenly by the pole rows' keep counts (4 and 10), the snapped angles still
alternated between two different gap sizes (e.g. 77°/103° for the
pole-most ring) and visibly clumped. Computing angles directly from the
row's own `keepCount` gives exact, uniform gaps (90° for 4 cards, 36° for
10) at the cost of breaking the shared-longitude-grid/meridian-snap
invariant — but only for these two thin outer rings, which carry too few
cards for meridian alignment to read visually anyway. The other 8 of 10
rings are untouched and still share the base grid.

## 2026-07-17 (4)

`POLE_SCALE` retuned from 0.5x to 0.7x and `NEAR_POLE_SCALE` from 0.75x to
0.8x.

Reason:
With the pole-ring column thinning in place (see decision below), the
lower-density rings no longer needed as aggressive a size cut to avoid
overlap — the smaller drop keeps pole cards closer in size to the rest of
the globe while still relieving crowding.

## 2026-07-17 (3)

The pole-most latitude ring drops 4 extra columns (on top of the existing
grid-fit omission) and the next ring in drops 2 extra columns, via
`POLE_EXTRA_SKIP`/`NEAR_POLE_EXTRA_SKIP` merged into the same
`createSkippedColumns` mechanism `sphereLayout.ts` already used for grid-fit
omissions on the outermost rings.

Reason:
Shrinking pole cards (see decision above) alone still left them touching at
the reduced size; thinning the column count on the same two ring tiers
(scaled down = fewer, more spaced-out cards) relieves the remaining
crowding. Cards keep their shared longitude angles, so the meridian-line
grid snap is unaffected — some duplicate photos simply don't get a slot,
dropping the total rendered cards from 136 to 124.

## 2026-07-17 (2)

The pole-most latitude ring is scaled to 0.5x and the next ring in to 0.75x,
via a `poleScale` field on each `SpherePoint` (`sphereLayout.ts`) multiplied
into `GlobeCard`'s existing depth-based scale through `PhotoGlobe.tsx`'s
`scale` field (previously hardcoded to `1`).

Reason:
Cards near the poles sit on rings with much smaller circumference, so at
uniform size they visually overlap. Shrinking only the outermost two rings
(rather than a continuous pole-distance falloff) relieves crowding while
keeping every card on its original latitude/longitude grid coordinate.

## 2026-07-17

Drag-to-spin uses raw pointer delta applied 1:1 (scaled by a
`DRAG_SENSITIVITY` of 0.35) directly to rotation during an active drag,
instead of easing drag input through the existing `FOLLOW` damping.

Reason:
Damping drag input made the globe feel laggy under the pointer during the
reference interaction; only released momentum should feel damped, not the
drag itself.

---

Drag and momentum tracking listens on `window` via Pointer Events
(`pointerdown/move/up/cancel`), same as the pre-existing parallax
`pointermove` listener, rather than scoping to the globe container element.

Reason:
Keeps the change fully isolated to `useGlobeRotation.ts` per the task scope
constraint — no ref needs to be threaded through `PhotoGlobe.tsx`. The globe
is the dominant interactive surface on the page, so window-wide drag start is
an acceptable trade-off.

---

On release, per-frame drag velocity (the last frame's delta, not an average)
decays every frame via `MOMENTUM_FRICTION` (0.95) until it drops below
`MOMENTUM_STOP_THRESHOLD` (0.01), then idle auto-rotation resumes by easing
`velocity.y` from its last momentum value toward `IDLE_SPEED` via
`IDLE_RESUME_BLEND` (0.04, replacing the previous unnamed 0.05 magic
number in the same spot).

Reason:
Reusing the existing Y-velocity easing as the idle-resume blend means
momentum hands off into idle spin without a second, separate interpolation
step, avoiding a visible seam at the moment momentum ends.

---

A capture-phase `click` listener on `window` inside `useGlobeRotation.ts`
calls `stopPropagation()`/`preventDefault()` on the next click if the
preceding drag moved more than `CLICK_SUPPRESS_DISTANCE` (4px), instead of
returning an `isDragging` flag for `GlobeCard.tsx` to consume.

Reason:
Keeps the drag/click-conflict fix entirely inside `useGlobeRotation.ts`
(scope constraint) rather than adding a new prop that `PhotoGlobe.tsx` and
`GlobeCard.tsx` would need to thread through and gate `onClick` on.

## 2026-07-16

Renderer uses CSS 3D.

Reason:
Avoid Three.js dependency.

---

Cards use a 72px photo surface with an 8px exterior white outline.

Reason:
The denser globe needs clearer space between cards, while an exterior outline
creates a stronger Polaroid mat without reducing the visible image area.

---

Card-local depth scale ranges from 0.82 to 0.94.

Reason:
CSS perspective still supplies spatial depth, while the narrower local range
keeps background cards visually consistent instead of making them too small.

---

The exterior white outline has a 1px black-10 contrast ring.

Reason:
The extra edge keeps white Polaroid frames visible against the white page
background without changing their size or color.

---

Opacity never changes based on depth.

Reason:
Back cards bleeding through looked incorrect.

---

Stable depth sorting is preferred over hiding rear cards.

Reason:
Entire globe should remain visible.

---

FLIP animation will use manual getBoundingClientRect().

Reason:
layoutId does not behave reliably with nested 3D transforms.

---

Source photos repeat eight times with distinct stable IDs.

Reason:
136 deterministic placements create a dense spherical surface while keeping
each card anchored to its own latitude/longitude point.

---

Cards use ten latitude bands with fourteen shared longitude angles.

Reason:
Shared angles restore clean meridian lines. The top and bottom bands each skip
two fixed angles, reducing pole crowding without changing the remaining grid.

---

Cards have no per-photo roll and use their true rotated surface angles.

Reason:
Photo ID-based rotation made the surface look scattered. Grid positions and
outward-facing normals now determine every card's orientation.

---

Cards use an 8px exterior Polaroid frame with a 0.94 maximum local scale.

Reason:
The reference keeps close cards slightly restrained while giving each photo a
more visible white mat.

---

Card tilt is derived from each point's rotated sphere coordinates.

Reason:
Front cards remain straight while edge cards foreshorten with the globe,
without replacing the existing CSS projection and depth-sorting renderer.

---

Cards use CSS translate3d for their rotated sphere coordinates.

Reason:
Manual 2D projection flattened the card surface into a ring. Letting the
existing CSS perspective camera project x, y, and z keeps cards positioned on
the globe while the stable depth sort prevents stacking artifacts.

---

Camera distance is 770px for a 315px sphere radius.

Reason:
The proportional reduction keeps the same front-to-rear foreshortening while
giving the packed globe more space in the page layout.

---

The lightbox shows one holographic photo card instead of the two-card
photo/note stack. The card tilts up to 9deg toward the pointer (hover),
a touch drag, or device tilt (phones only, `(hover: none)`; iOS asks for
motion permission on the first tap). A tap or click flips it on the Y axis
to the note on its back. Each tap adds ±180deg in the direction it was
tapped, so the card keeps turning instead of unwinding. Horizontal swipes
and arrow keys still change photos, and the card always starts and closes
photo side up. This replaces the two-track slide and the note-spread
intro: the slide now uses one track, and the `lightboxNoteSpread` and
`postcardStack` tunables are gone. Everything new is tuned in `holoCard`.

Tilt, glare and foil are framer-motion values (springs into CSS transforms
and gradient templates), so tilting never re-renders React. The front
stacks a faint clear-coat sheen, a narrow rainbow foil band (multiply so it
tints the white border, screen so it lights the photo without crushing
shadows) and a soft-light glare that follows the light. The back is matte
paper whose only shiny element is a perforated holo stamp.

Reason:
Matches the holographic-ticket reference: a single physical object that
catches light as it moves, with the note as the back of the print rather
than a second card. Tilt is disabled while the overlay's flat fly-image is
on screen (intro and close) so the two layers stay aligned.

---

The holo print is a 3-unit-thick slab (first 6, thinned on review), not a plane. The front and back sit
±1.5 units on Z, and four paper-core strips stand between them, so the edge
shows mid-flip and at a tilt. Tilt max is now 12deg so the edge reads.
Lighting is one fixed key light (up-left, toward the viewer): each face gets
Lambert shading from its tilted normal. The glossy front adds a specular
hotspot placed where the gloss mirrors that light to the eye (half-vector
minus normal), brightening as they align, plus a soft room-reflection
sweep. The matte back gets diffuse light and a dull broad sheen only. The
cast shadow sits outside the 3D stack, narrowing edge-on and spreading as
the card lifts mid-flip.

Age is generated per photo id (seeded): a clip-path outline with nibbled
corners and 0–2 shallow chips per edge (mirrored on the back), 1–2 creases
that crack white on the gloss and dent on the matte, and warm grime plus a
light-side rim at the edges. Small cards (mobile) boost the caption and the
frame by the same sqrt falloff, and the card grows to fit
(`cardHeightFor`). The overlay sizes the card with the same function, so
the caption no longer spills past the bottom edge.

Reason:
The print should read as a physical object under one light: thickness from
real geometry, gloss vs matte from specular vs diffuse only, and wear that
stays the same between visits instead of randomizing on each render.

---

Desktop shows the lightbox card at 1.2x its design size
(`DESKTOP_CARD_SCALE`), still capped by the viewport height. The print has
8-unit rounded corners (4 at first) (each worn to a slightly different radius) and the
photo window has 2-unit corners. Wear is more legible: chips are deeper and
show a darker fibre lip, and each crease gets a splintered hairline branch.

Reason:
At design size the card felt small on large screens, and the first wear
pass was too faint to read as an old print at normal viewing distance.

---

The note is written in Nothing You Could Do (a loose ballpoint hand) in
blue ink along the bottom of the back (above the card padding) on a slight
slant, with the signature below it to the right; the dashed address line was
dropped to make room. Each line is two stacked copies: a
transparent "groove" whose text-shadows read as a pen impression (dark upper
-left wall, lit lower-right lip), and the ink, multiplied into the paper and
masked with noise so flecks of paper show where the ink skipped. The holo
stamp is 80x96 (a multiple of the 8px perforation grid), shown at 1.95x
(1.5x, then 1.3x on top) scaled from its top-right corner so it stays tucked
in the corner. It is dressed as a real stamp stuck on the back: tilted 3deg
with a tight contact shadow, faded foil inside a printed frame, a hairline
crease, a dog-eared bottom-left corner (folded flap showing the plain paper
back, with its own shadow), and a wavy-line circular postmark with the place
and the photo's date, in multiplied ink that skips like the note. The card has no
visible focus ring, at the owner's request.

Reason:
The back should feel like someone scribbled on a real print with a
ballpoint, not like set type.

---

The cast shadow is a solid black shape with a CSS blur filter, not a
box-shadow. box-shadow never paints inside its own box, so once the tilted
card stopped covering that box it showed as a lighter rectangle. The
paper-edge strips stop short of the rounded corners so their square ends
don't poke out mid-flip.

---

On phones (< 640px) the card is 1.2x the old 55px-per-side margin width
(`MOBILE_CARD_SCALE`), still capped by the 0.8 x CARD_W and viewport-height
limits. The side arrows are hidden on mobile, so the tighter margin is free.

---

Decision: The paper edge follows the worn outline, chips included.

The card's thickness used to be four straight strips along the original
rectangle, and each face had a 1px inset highlight on that rectangle too. So
next to a chip you could see the old straight edge lit up above or below it,
and the chip itself read as a flat 2D cut-out. Now the outline polygon that
clips the faces is split into runs, and each run gets its own 3px wall of
paper core plus a bevelled lip on each face. Every run is lit from its real
3D normal (the card's tilt and flip applied, the same key light as the
faces), so a chip's angled walls catch a glint as they turn toward the light
and fall into shade as they turn away. Chips show rough, slightly darker
paper core where the coating broke away; the rounded corners get walls now
as well.

Reason:
Real chipped paper catches light inside the chip, not along the edge that
used to be there.
