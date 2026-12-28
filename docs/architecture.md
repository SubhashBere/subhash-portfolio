# Subhash Bere — Premium XR Portfolio Architecture (v1.0)

## 1. Strategic Overview

**Positioning**: *"Subhash Bere doesn't just develop applications. He builds interactive experiences that connect the physical and digital worlds."*

This architecture replaces the previous React SPA with a **modular Vanilla JavaScript (ES Modules) + Vite + Three.js + GSAP + Lenis** frontend backed by **Supabase (PostgreSQL + Auth + RLS + Edge Functions)** and **Cloudflare R2** for large media and Unity WebGL builds.

---

## 2. Source Code Structure

```text
Portfolio/
├── index.html                  # Phase 01/02 entry (fonts, OG meta, canvas + hero shell)
├── package.json                # Vite, Three.js, GSAP, Lenis, @supabase/supabase-js
├── vite.config.js              # Relative/clean build, PDF watcher ignore, asset optimization
├── .env.example                # Public VITE_SUPABASE_* + server-only R2/service_role keys
│
├── public/
│   ├── favicon.svg             # Minimal architectural SB monogram
│   ├── fonts/                  # Self-hosted or preconnected web fonts
│   ├── images/                 # Verified portrait & editorial imagery
│   ├── files/                  # subhash-bere-resume.pdf
│   ├── models/                 # Optimized Draco/Meshopt .glb assets (hero/hologram)
│   └── textures/               # KTX2 / compressed textures
│
├── src/
│   ├── main.js                 # Application bootstrap
│   ├── core/
│   │   ├── App.js              # Lifecycle, reduced-motion, quality tier orchestration
│   │   ├── Router.js           # Client routing (/, /projects/:slug, /admin)
│   │   ├── EventManager.js     # Central pub/sub & resize/visibility listeners
│   │   └── AssetLoader.js      # Lazy GLB/texture/media loader with progress & cache
│   ├── scenes/
│   │   ├── HeroScene.js        # Vast reflective water + architectural arches + holographic XR prism
│   │   ├── WaterShader.js      # Custom GLSL vertex displacement + Fresnel/refraction/specular fragment
│   │   ├── CameraController.js # Slow ambient drift + pointer parallax + scroll-driven spline
│   │   └── Lighting.js         # Warm luxury daylight, rim highlights, atmospheric #F6F4EF fog
│   ├── animations/
│   │   ├── ScrollAnimations.js # GSAP + ScrollTrigger timelines (Phase 03+)
│   │   ├── TextAnimations.js   # Editorial word/line reveals
│   │   └── TransitionManager.js
│   ├── components/             # Modular UI components (Phase 03+)
│   ├── services/               # Supabase client, projects, games, media (Phase 04+)
│   ├── admin/                  # Private CMS dashboard & editors (Phase 06+)
│   ├── styles/
│   │   ├── tokens.css          # Colour, typography, spacing, z-index, motion tokens
│   │   ├── global.css          # Reset, base typography, luxury editorial surfaces
│   │   ├── components.css      # Buttons, pills, telemetry HUD, monogram header
│   │   └── responsive.css      # Breakpoints (1440px, 1024px, 768px, 390px)
│   └── utils/
│       ├── deviceDetection.js  # GPU tiering, DPR cap, reduced-motion & mobile checks
│       ├── performance.js      # Rolling FPS monitor & adaptive quality downscaling
│       └── cleanup.js          # Three.js geometry/material/texture/renderer disposal
│
└── docs/
    ├── architecture.md         # This file
    ├── design-system.md        # Design tokens, typography, wireframe specs
    ├── database-schema.md      # PostgreSQL + RLS + R2 plan (Phase 04/06)
    └── deployment.md           # GitHub + Vercel + Supabase + R2 guide (Phase 08)
```

---

## 3. Responsive Wireframes (Homepage Blueprint)

### Desktop (1440 × 900)
```text
+-------------------------------------------------------------------------+
| [SB] SUBHASH BERE          Work   Experience   Arcade   Profile   [Let's Connect] |
+-------------------------------------------------------------------------+
|                                                                         |
|   SUBHASH BERE · XR SOFTWARE ENGINEER                                   |
|                                                                         |
|   BUILDING WORLDS                                                       |
|   BEYOND REALITY.                  [ Three.js Water Realm +             |
|                                      Sculptural Arches +                |
|   Where immersive technology         Floating Holographic XR Prism ]    |
|   meets human imagination.                                              |
|                                                                         |
|   [ Explore My Work ↗ ]  [ View Resume ]  [ Let's Connect ]             |
|                                                                         |
|   SCROLL TO EXPLORE ↓                        [ GPU Tier: HIGH · 60 FPS ]|
+-------------------------------------------------------------------------+
| 02 · ABOUT — Beyond the Screen. Into Experience.                        |
|   2-col editorial split: Portrait / human-centered 3D visual | Bio + 4.5+ yrs |
+-------------------------------------------------------------------------+
| 03 · SELECTED WORKS — 2-col large editorial cards (cover, tags, video/hover) |
+-------------------------------------------------------------------------+
| 04 · PLAY THE EXPERIENCE — Browser Game Arcade (Click-to-Load Unity WebGL/HTML5) |
+-------------------------------------------------------------------------+
| 05 · TECHNICAL EXPERTISE — Interactive 3D / Spatial Skill Objects       |
+-------------------------------------------------------------------------+
| 06 · PROFESSIONAL JOURNEY — Scroll-driven Timeline (Glimmora, Albatross, MXR) |
+-------------------------------------------------------------------------+
| 07 · LET'S CONNECT — "HAVE AN IDEA BEYOND REALITY?" + Form + Links      |
+-------------------------------------------------------------------------+
| 08 · CINEMATIC FOOTER — Minimal 3D ambient object + links + copyright   |
+-------------------------------------------------------------------------+
```

### Tablet (768 × 1024)
- Header collapses nav links into a clean slide-over menu trigger while keeping `[SB]` monogram and `[Let's Connect]` CTA visible.
- Hero shifts to single-column upper-left editorial typography over full-bleed 3D water canvas; holographic prism shifts slightly right/up for legible text contrast.
- Project grid remains 2-column with tighter gutters (`24px`); Experience timeline stacks vertically.

### Mobile (390 × 844)
- Sticky top bar (`64px` height) with `[SB]` monogram and menu button.
- Hero canvas runs in **Performance / Balanced** mode (capped DPR `<= 1.5`, reduced wave octaves, fewer particles).
- Typography scales smoothly via `clamp()`: Headline `clamp(2.75rem, 9vw, 6.25rem)`.
- CTAs stack cleanly with `44px+` minimum tap targets; GPU telemetry HUD collapses to a compact pill.

---

## 4. Navigation & Interaction Specifications

1. **Top Navigation**: Fixed translucent porcelain glass (`rgba(246, 244, 239, 0.72)` with `backdrop-filter: blur(14px)`), `1px solid var(--color-mist)` bottom hairline on scroll.
2. **Hero Interactions**:
   - **Camera**: Gentle sinusoidal orbital breathing + subtle pointer parallax (`±0.45` X, `±0.2` Y) damped via lerp.
   - **Water Shader**: Continuous multi-directional Gerstner/sine vertex displacement, analytical normal calculation, Fresnel sky/champagne reflection, depth-based Porcelain-to-Ice-Blue tinting, and crisp sun specular highlights.
   - **Holographic XR Object**: Multi-ring gimbal + translucent faceted icosahedron core that rotates smoothly and tilts toward the pointer.
   - **Reduced Motion**: `prefers-reduced-motion: reduce` freezes continuous camera drift and particle motion, keeping a serene static/minimal-shimmer frame.
3. **Scroll Orchestration (Phase 03)**: GSAP + ScrollTrigger drives camera dolly from hero water plane into architectural depth while fading hero typography cleanly.

---

## 5. Hero Scene Composition & 3D Asset Requirements

- **Water Plane**: High-subdivision (`180×180` High, `110×110` Balanced, `64×64` Performance) horizontal plane with custom GLSL shader. Zero expensive planar render-target passes on lower tiers; uses analytical sky + environment cubemap/gradient reflection for GTX 1650 60 FPS lock.
- **Sculptural Architecture**: Procedural minimalist architectural arches, stepped travertine/porcelain plinths, and slender champagne-gold datum lines rising from the water. (Ready to swap/augment with Draco-compressed `.glb` models in `public/models/`).
- **Holographic Object**: Suspended glass/ice-blue wireframe + iridescent inner core + orbital rings above a reflective water pedestal.
- **Particles**: Lightweight `THREE.Points` (280 High / 140 Balanced / 60 Performance) drifting upward like mist/data motes.

---

## 6. Supabase & Cloudflare R2 Setup Plan (Phase 04 / 06)

- **Supabase PostgreSQL Tables**: `profiles`, `project_categories`, `projects`, `project_media`, `games`, `game_assets`, `skills`, `experiences`, `site_settings`, `social_links`, `contact_messages`.
- **Row Level Security**: Public `SELECT` restricted to `published = true`; all `INSERT`/`UPDATE`/`DELETE` restricted to authenticated admins verified against `profiles.role = 'admin'`.
- **Cloudflare R2**: Direct presigned uploads (via Supabase Edge Function) for images, MP4/WEBM videos, `.glb` models, and extracted Unity WebGL builds (`Build/*.loader.js`, `*.framework.js`, `*.data`, `*.wasm`). No large binaries stored in GitHub.
