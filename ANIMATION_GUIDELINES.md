# Animation guidelines

Avara moves like cut paper filmed one frame at a time. The rule that makes it work:

> **Decoration is stepped. Anything a person controls is smooth.**

Waves, clouds, palms, stars and the airplane update 8 to 12 times a second, like stop motion. Buttons, menus, dialogs, filters and dragging run at the screen's full rate and finish in under half a second.

Movement is CSS unless it has to follow a path or a finger. There is no animation timeline library, no smooth-scroll library and no canvas.

## The pieces

| Piece | What it does | Where |
| --- | --- | --- |
| `<Scene>` | Holds looping artwork. Loops only run while it is on screen | `components/brand/scene.tsx` |
| `<Reveal>` | One entrance when scrolled to: `rise` or `drop` | `components/brand/scene.tsx` |
| `<Strip>` | A tiling band (waves, crowd, skyline), drifting or `still` | `components/brand/art.tsx` |
| `<Doodle>` | Draws a stroke by hand, then "boils" between three jittered copies | `components/brand/doodle.tsx` |
| `<FlightPath>` | The airplane drawing its own dotted route | `components/brand/flight.tsx` |
| `<MapLoader>` | The folded map shown while Avara works | `components/planner/folded-map.tsx` |

The keyframes and the classes below are in `src/styles/motion.css`.

### Loops

Put these on artwork inside a `<Scene>`, always together with `loop`:

| Class | Motion | Default |
| --- | --- | --- |
| `a-tide` | Slides one tile sideways, for `<Strip>` | 30s, 240 steps |
| `a-sway` | Rocks from its base, for palms and flags | 5s, 20 steps |
| `a-bob` | Floats and tips, for boats and gulls | 4s, 16 steps |
| `a-drift` | Wanders sideways and back, for clouds | 40s, 200 steps |
| `a-spin` | Turns slowly, for the sun | 60s, 240 steps |
| `a-twinkle` | Fades, for stars | 2.4s, 8 steps |

The belt of ideas on the homepage (`.belt`, in `components/home/prompt-belt.tsx`) is the exception. Its slips are buttons, so it glides smoothly and slowly, and stops under a pointer, a finger or the keyboard. With motion off it is a row to scroll by hand. Don't build a second one: one moving row per page is plenty.

Tune them with CSS variables: `--dur`, `--delay`, `--sway`, `--drift`, `--origin`.

```tsx
<Scene className="absolute inset-0 -z-10" aria-hidden>
  <Art name="palm" className="loop a-sway absolute bottom-0 right-0 w-64" style={{ "--dur": "7s" } as CSSProperties} />
</Scene>
```

Aim for 4 to 8 frames a second: a 30-second tide takes 240 steps. Moves that go out and come back count their steps each way, so a 5-second sway takes 20. More looks computer-smooth, and fewer looks broken.

### One-time moves

| Class or part | Used for | Time |
| --- | --- | --- |
| `a-rise` | Content arriving | 0.55s |
| `a-drop` | Postcards and prints landing with a slight turn | 0.7s |
| `a-route` | A dotted route appearing stop by stop | 1.1s, 13 steps |
| `a-pop` | The save button | 0.4s |
| Hover lift | Buttons and cards | 0.15 to 0.3s |

Entrances use `--ease-paper`: a quick start and a long, soft landing.

## The airplane

It is the one from the logo, and it means **"you're going somewhere"**. It appears:

- in the hero, once, on arrival
- on the send button, and flying off when a plan is sent
- on the folded map while a trip is being made
- between stops in the itinerary and on boarding passes
- at the end of the homepage, landing
- in confirmation and lost-page states

It never circles a page for decoration. If you add it somewhere new, there should be a departure or an arrival.

`<FlightPath>` flies once when it scrolls into view. Pass `progress` (0 to 1) to drive it yourself, or `loop` for a loading state.

```tsx
<FlightPath d="M10 150 C90 60 190 40 290 96" box={[320, 200]} plane={64} className="w-80" />
```

## Holding still

Two things stop the motion, and both leave a finished picture rather than an empty space:

1. **The device setting** (`prefers-reduced-motion`). Loops are off, drawings are complete, reveals are visible, and the airplane is at its destination.
2. **"Pause moving artwork"** in the footer, or the switch in settings. Waves and clouds move for longer than five seconds, so WCAG 2.2.2 asks for a way to stop them.

In a component, `useStill()` is true for either. Use it for anything timed in JavaScript. CSS loops inside a `<Scene>` need nothing extra.

Never put information only in motion. The loading map has a text status, and the airplane is hidden from screen readers.

## Keeping it fast

- Animate `transform`, `translate`, `rotate`, `scale`, `opacity` and `clip-path`. Never `width`, `top` or `box-shadow`.
- Every loop lives in a `<Scene>`, so off-screen artwork costs nothing.
- Text is never hidden waiting for JavaScript. Reveals only hide content once the script has confirmed it is running.
- Artwork further down the page waits until the first load has finished (`.defer` in `paper.css`).
- Scrolling is the browser's own. Nothing pins, snaps the page or changes its speed.
- `motion/react` is loaded only by the itinerary editor, for reordering by drag.

## Before adding an animation

1. What does it tell the person, or which place does it belong to? If neither, leave it out.
2. Is there already a moving thing in this view? One main movement per screen is enough.
3. Does the page still make sense with motion off?
4. Does it hold 60 frames a second while scrolling, with the processor slowed four times in DevTools?
