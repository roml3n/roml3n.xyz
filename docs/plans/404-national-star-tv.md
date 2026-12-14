# 404: the National Star TV

Status: first playable version built (`app/components/tv404/`). Still to
tune: TV details, grass, and a real-device test of the Rick Roll autoplay.

TV as built (from Rome's picks and reference photos): a black plastic chunky
CRT with a deep sloped well around the glass, a tapered hump at the back with
vent slots and handle grooves, and a control ledge under the screen. The
ledge holds the speaker grille, the five signal dots and three knobs.

The rendered TV is unbranded on purpose: no brand name, logo or badge
anywhere on the model. "National Star" is only the name of the memory. The V antenna sits at the top back, with ball tips.

## The idea

The 404 page becomes a 3D scene: Rome's childhood black-and-white
**National Star** CRT TV, sitting straight on the grass on top of a
shallow grassy hill on a bright late afternoon. Why is it on a hill? That's where the signal is.

The visitor fights bad reception to get a picture, and the payoff for all
that effort is a Rick Roll.

It replaces the space shooter game (`components/SpaceShooter404.tsx` and
`public/not-found/` go away).

### Words that carry the story

- **Mchele** ("rice"): what we called the static on the screen.
- **Kurukaruka**: the picture jumping or rolling up and down when the signal
  was bad.

## Scene

### Reference mood (shared by Rome)

The reference is a render of a beige vintage computer sitting alone on a
grassy hill. It's the mood to aim for, not a design to copy: our object is
the National Star, and the screen is black and white.

What to take from it:

- **Composition:**
  - a low camera, almost at grass level;
  - one gently domed hill filling the bottom third;
  - the object dead centre;
  - lots of empty sky above it.
- **Light:**
  - a clear, deep blue sky that gets lighter toward the horizon;
  - a low warm sun from one side that catches the grass tips and one face
    of the object.
- **Grass:** longish and dense, with sunlit tips and darker roots. The
  silhouette breaks up along the hill's ridge line.
- **Screen glow:** a soft bloom or halo spilling past the bezel. The screen
  reads as the only "electric" thing in a natural scene.
- **Floating dandelion seeds:** a few drifting slowly across the frame. A
  cheap particle layer that adds a lot of life. Keep it to a handful.
- **Test card:** the reference shows colour bars. Ours would be a
  black-and-white test pattern, a nice extra channel or a "no signal"
  state.

- **Style:** realistic-ish. Grounded materials and lighting, but not
  photoreal; avoid the uncanny.
- **Hill:** shallow and grassy. The grass sways a little in the wind
  (instanced blades with a wind shader, so it stays cheap).
- **No cabinet** (decided). The TV sits straight on the grass, like the
  reference. It's cleaner, and the lone object on the hill is the image.
- **TV:** the National Star, modeled from Rome's memory (see open questions).
  The screen is the hero.
- **Time of day:** bright late afternoon, like the reference (decided). A
  deep blue sky and a warm low sun from one side. The screen's glow still
  reads as a soft halo, and it flickers faintly onto the grass right in
  front of the TV. When the Rick Roll plays, that glow pulses with the
  video.
- **Camera:** low, looking slightly up at the TV, as if sitting on the grass
  in front of it.
- **Tilt:** the scene tilts a little with the cursor (or a drag on touch).
  Max about 15°. No orbiting and no 360°.

## Interaction

### V antenna (rabbit ears)

Each of the two rods can be:

- **swung**: drag the tip to change the rod's angle;
- **extended or collapsed**: drag along the rod to telescope it.

Each page visit picks a **random sweet spot** (an angle and a length for
each rod), so it can't be memorized.

### Signal

Signal strength comes smoothly from the distance between the rods and the
sweet spot:

| Signal | Screen |
|---|---|
| Low | Heavy mchele, fast kurukaruka, loud hiss |
| Mid | Static thins out, the roll slows, a ghost image appears |
| High | Almost clean, with slight jitter |
| Full | Clean picture |

- **Indicator:** 5 signal dots on the bezel, going red → amber → green.
- **Payoff:** all 5 green, held for about 0.5s, then the Rick Roll plays.
- **Forgiveness:** a soft snap or magnetism near the sweet spot. If the
  visitor has struggled for about 30s, one dot blinks as a hint.
- **Way out:** a "take me home" link stays visible the whole time.

### Accessibility

- The rods are focusable: Tab to a rod, arrow keys to swing it,
  Shift + arrows (or similar) to extend or collapse it.
- With reduced motion on: a gentle jump instead of a hard roll, and no
  grass sway.
- Audio (static hiss) starts only after a user gesture. Autoplay is muted.

## Rick Roll

Use the **official YouTube embed** (youtube-nocookie), not a self-hosted GIF.
The music video is copyrighted, and the embed is the licensed way to show it.

It must start playing by itself the moment the signal locks. The visitor
never presses play. How to make that work:

- **Muted autoplay always works.** All browsers allow it, YouTube included
  (`autoplay=1&mute=1&playsinline=1`).
- **With sound, mostly works.** Dragging the antenna counts as user
  interaction with the page. With that, plus `allow="autoplay"` on the
  iframe, Chrome, Edge and Firefox let the embed play with sound. Drive it
  through the YouTube IFrame Player API: `playVideo()`, then `unMute()`.
- **Safari (iOS especially) is stricter.** It may only allow muted
  playback. Fallback: the video still plays muted, and an on-screen
  TV-style "🔇 tap for sound" volume bar appears. Detect this with
  `isMuted()` after `playVideo()`.
- **No loading delay at the payoff.** Create the player and cue the video
  (`cueVideoById`), hidden and paused, once the signal reaches about 3
  dots. When it hits 5 it starts instantly.
- **Hide YouTube's chrome** (`controls=0`, `rel=0`, `playsinline=1`), and
  scale the iframe slightly inside the curved screen mask so the title
  overlay is cropped.
- Style it to match the TV: black and white, scanlines, curved glass. Do
  this with CSS filters or a shader overlay on top of the iframe.
- Test on a real iPhone before shipping. Autoplay rules change, and the
  sandbox here can't reach YouTube.

## Tech sketch

- three.js through React Three Fiber (plus drei for helpers), loaded only on
  the 404 route so the rest of the site's perf is untouched.
- TV and antenna are built in code (rounded boxes, cylinders and so
  on). Each antenna rod is its own mesh with pivot and telescoping segments.
- The screen is a shader material doing:
  - mchele noise;
  - scanlines;
  - barrel distortion;
  - vertical roll;
  - ghosting.
  
  It's driven by one `signal` uniform from 0 to 1.
- The screen also acts as an emissive light source (plus bloom) that tints
  the grass right in front of the TV.
- Grass: instanced blades with vertex-shader wind.
- Sound: a short loop of static, with its volume and filter driven by
  `signal`.

## Open questions (from Rome's memory)

1. Body: what colour and material? Wood finish, black plastic, cream or
   silver?
2. Size and shape: a small portable or a chunky box? Rounded or square
   corners?
3. Knobs and buttons: where were they, and how many? A channel dial on the
   side, or under the screen?
4. Antenna: on top in the centre, or toward the back? Ball tips on the rods?
5. "National Star" badge: where was it, and in what colour?
6. Scars: a crack, a sticker, a missing knob, anything that made it *ours*.
7. Reference photos of a similar National Star model, with notes on what
   was different about ours.
