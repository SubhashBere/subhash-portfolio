# Design system

## Public portfolio

**Mode:** Experience. Subhash's verified work and identity lead; navigation and controls remain quiet and useful.

The public page uses an original midnight-and-gold cinematic world: a capsule navigation, a left-side introduction, a central portrait framed by a golden aperture, and selected projects at right on wide screens. On narrow screens, the portrait leads the introduction and selected work becomes a swipeable rail. The lower sections preserve the real résumé content and remain readable over the scene.

### Palette and type

- Midnight blue `#080e19` anchors the public canvas; warm paper and muted blue-gray keep copy legible.
- Gold `#f0b547` / `#ffda82` marks the portal, calls to action, active controls, and cursor agents. Teal is a restrained secondary accent.
- Use dark glass selectively for navigation and content panels, not as a substitute for hierarchy.
- Barlow Condensed carries the name and display headings; Source Sans 3 carries body copy and controls.
- Project cards use owner-provided images when available and original vector artwork otherwise.

### Motion and depth

- A full-screen Three.js scene places a layered gold portal around the real portrait, with fine orbital rings, radial light, drifting particles, ground glow, a distant low-poly skyline, and a subdued starfield. Keep it behind content, align it responsively to the portrait, cap pixel ratio at 1.5 and rendering at 30 fps, pause when the tab is hidden, and honor reduced-motion preferences.
- The hero copy, portrait, and project rail arrive in a restrained stagger; the scroll cue has a subtle bob. Keep both motions brief and disable them for reduced-motion users.
- Once the page has loaded, a 14-agent cursor flock follows a moving mouse in a short snake-like trail and forms a slow orbit when the pointer pauses. Keep the system cursor visible; disable the flock for touch and reduced-motion users.
- `CursorReveal` remains the separate one-shot scroll reveal for content. The portrait and project cards keep their restrained pointer-driven tilt.
- Effects never block reading or navigation, and the private editor does not inherit the public cinematic motion.

## Private editor

The owner editor is a separate Operate surface. Preserve its clear forms, authentication states, and subdued light controls; do not apply the public portfolio's glass or motion treatments to management tasks.
