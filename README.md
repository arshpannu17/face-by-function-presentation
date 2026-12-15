# Face by Function

An interactive AP Calculus AB/BC presentation by Yash Kareer and Arsh Pannu. The film has 32 manual cues. Allow 5:20 for the film and 1:30 for your separate website demonstration, for a total of 6:50.

## Run and present

Use Node 22.13 or newer. From this folder, install dependencies and start the local server.

```sh
npm ci
npm run dev
```

Open [localhost:5180](http://localhost:5180/) and keep the terminal running. The film uses local assets. Open [Face by Function](https://face-by-function.vercel.app/) in a separate browser tab before presenting.

**On cue 6**, click the Vercel link to open the website in a separate tab, or switch to a tab you already opened. After your demonstration, return to the presentation and advance once to start the derivatives. The presentation waits for you.

Move the pointer near the bottom of the frame to reveal controls. Press **F** then **R** to start the film in fullscreen.

| Action | Controls |
| --- | --- |
| Next cue | Click, →, ↓, Space, Enter, Page Down or N |
| Previous cue | Right-click, ←, ↑, Backspace, Page Up or P |
| Fullscreen | F or F5 |
| Section menu or direct jump | M or 1–6 |
| Restart the film | R or Home |
| Jump to the finale | End |
| Toggle black screen | B |
| Toggle rehearsal dots | D |
| Dismiss blackout or menu | Escape |

[Still mode](http://localhost:5180/?still) provides a reduced-motion version. [Print view](http://localhost:5180/?print) shows one page per cue. Save as a landscape PDF with backgrounds enabled, no margins and no browser headers or footers. Refresh the [PDF backup](output/pdf/Face-by-Function.pdf) after edits.

## Rehearsal timing

| Cues | Section | Target |
| --- | --- | --- |
| 1 | Project title and presenters | 0:10 |
| 2 | Problem and motivation | 0:45 |
| 3–6 | Reference photo, layer assembly, comparison and website link | 0:30 |
| Separate tab | Live website | 1:30 |
| 7–15 | Derivatives | 1:30 |
| 16–27 | Limits, subtracting the lids, integration and scaling | 1:30 |
| 28–29 | Findings | 0:20 |
| 30 | Significance | 0:12 |
| 31 | Limitations | 0:13 |
| 32 | Exit: Q.E.D. and any questions | 0:10 |

The final five cues total 55 seconds. The times are rehearsal targets, with manual advancement throughout.

## Cue 2 speaker notes · 45 seconds

Imagine drawing a character for an animation. You want the character to smile in the next frame, but you want the mouth to stay the same width. In parametric digital art, a parameter is a number you can change in an equation. Watch the corners of the mouth as we change just one number. The center stays fixed while a frown becomes a smile.

That led us to our research question. How can mathematical functions and calculus be used to generate customizable facial artwork and precisely control its geometric properties?

We started with this photograph.

## Reproducing the math

The comparison uses the supplied photo and graph. The layer animation approximates the portrait using hand-selected settings in `referenceDesign`. The comparison displays the supplied screenshot itself. The calculations use the following reproducible settings, starting from Reset with face width 8 and height 10.

| Investigation | Settings | Check |
| --- | --- | --- |
| Smile | Width 3.00, Vertical Position 0, Smile 0.45 | Right slope 0.60 |
| Wider smile | Width 3.40, Smile 0.45 then 0.51 | Right slope 9/17 then 0.60 |
| Right eye | Size 1.00, Spacing 1.55 | Corners at (0.75, 1.2) and (2.35, 1.2) |
| Larger eye | Size 1.25, same spacing | Corners at (0.55, 1.2) and (2.55, 1.2) |

**Mouth.** Half-width w and rise a give M(x) = (a/w²)x² − 2.6 on [−w, w]. The derivative 2ax/w² gives corner slopes ±2a/w. The second derivative 2a/w² determines concavity. The baseline minimum is (0, −2.6). Setting 2a/1.7 = 0.60 gives a = 0.51.

**Eye.** With Size 1, the upper lid is U(x) = 1.52 − 0.5(x − 1.55)². The lower lid is L(x) = 0.88 + 0.5(x − 1.55)². Both approach 1.2 from inside [0.75, 2.35] at either endpoint. Their slopes differ there, so the two corners are sharp. The upper derivative 1.55 − x vanishes at the maximum (1.55, 1.52).

**Strip height.** Distribute the minus sign over the whole lower equation.

    U(x) − L(x)
    = 1.52 − 0.5(x − 1.55)² − [0.88 + 0.5(x − 1.55)²]
    = (1.52 − 0.88) − (0.5 + 0.5)(x − 1.55)²
    = 0.64 − (x − 1.55)²

**Area.** Integrate this height directly from 0.75 to 2.35. An antiderivative is F(x) = 0.64(x − 1.55) − (x − 1.55)³/3. At the bounds x − 1.55 is −0.8 and +0.8. The values of F have opposite signs and equal magnitude. The area including the pupil is F(2.35) − F(0.75) = 2(0.64 × 0.8 − 0.8³/3) = 256/375 ≈ 0.6827 square units.

**Scaling.** Every strip gets s times wider and s times taller, so the total area is A(s) = s²A₀. At Size 1.25 the eye grows from 1.60 to 2.00 in width and from 0.64 to 0.80 in height. Area grows by a factor of 1.25 × 1.25 = 1.5625, an increase of 56.25%, to 16/15 square units. The slope at each corresponding point stays the same because rise and run change by the same factor.

## Editing and checks

- `src/config.ts` holds names, assets, designs, cues and timing. `src/main.tsx` handles navigation and printing.
- Three.js, WebGL and GSAP animate the camera and 3D components in `src/film/`. Analysis settles into upright 2D graphs in `src/Graph.tsx`. `src/Calculus.tsx` shows the calculations.
- `src/manim/` renders equations with MathJax and animates them Manim-style: Write, TransformFromCopy and Circumscribe. KaTeX is the fallback until the engine loads.
- `src/film/lens.ts` adds bloom, grain and vignette. It turns itself off before the resolution drops if the frame rate falls. Add `?full` to the URL to keep full quality on a fast machine.
- `src/film/physics.ts` loads Rapier. The Riemann strips drop and settle between the lids, and the portrait plates on the last cue fall and rock to rest. Without Rapier, both use the original eased motion.
- `public/models/studio.json` holds the stand base, standoff bolts and plate frame. `blender/` rebuilds it with Blender 4: `python3 blender/textures.py`, then `blender -b -P blender/studio.py`, then `node blender/embed.mjs`. Add `-- --preview out.png` for a Cycles render.
- `public/models/finale.json` holds the exit monument: the end-of-proof block (∎) and its engraved plinth. `blender -b -P blender/finale.py` rebuilds it, and `node blender/embed.mjs` converts it. On the exit cue the portrait smiles and comes apart, and the block drops onto the plinth with Rapier physics. The face itself is always drawn from its equations.
- Without WebGL, the film falls back to a flat projection.
- `editor/math/` and `editor/controls.ts` preserve the original curve models and slider definitions from commit `d651457`.
- `npm test` checks timings, curves, derivatives, limits and numerical area across all 51 eye sizes. `npm run build` checks types and builds `dist/`. Run `npm run preview` to inspect the build.
- For Vercel, use this folder as the Vite project root and serve `dist/`. No backend, keys or environment variables are required. Publishing makes both supplied images public.
