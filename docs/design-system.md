# Subhash Bere — Design System 1.0

## 1. Creative Direction
- **Concept**: Cinematic Digital Realm × Human-Centered XR × Dynamic Water
- **Theme**: Warm Luxury Light (Porcelain & Warm White surfaces, Graphite ink, controlled Champagne Gold & Ice Blue accents)
- **Visual Benchmark**: Apple product storytelling × Cartier editorial restraint × Unreal Engine 5 / Three.js atmospheric depth.

---

## 2. Colour System

| Token | Hex | Role | Usage Rule |
| :--- | :--- | :--- | :--- |
| `--color-porcelain` | `#F6F4EF` | Primary background | Page canvas, atmospheric fog, soft elevation |
| `--color-white` | `#FFFFFF` | Elevated surface | Cards, modals, crisp architectural highlights |
| `--color-graphite` | `#202124` | Primary ink | Headlines, body text, primary CTAs |
| `--color-champagne` | `#B99A65` | Luxury accent | Hairline rules, active states, monogram details, subtle metallic rims |
| `--color-ice-blue` | `#8CCFE8` | Technology accent | XR/holographic highlights, water Fresnel/refraction tint, telemetry badges |
| `--color-mist` | `#DCE1E3` | Structural border | Dividers, card borders, subtle gridlines |

**Rule**: Gold (`#B99A65`) and Ice Blue (`#8CCFE8`) are controlled highlights — never dominant background fills.

---

## 3. Typography

| Role | Font Family | Weights | Tracking / Leading |
| :--- | :--- | :--- | :--- |
| **Display** | `Instrument Serif`, `Cormorant Garamond`, serif | 400, 400 italic | `-0.025em` / `0.94` |
| **Headings & UI** | `Manrope`, sans-serif | 400, 500, 600 | `-0.01em` / `1.5` |
| **Technical Labels** | `IBM Plex Mono`, monospace | 400, 500 | `+0.14em` / `1.2` (uppercase) |

### Type Scale
- `--text-hero`: `clamp(3rem, 7.2vw, 6.5rem)`
- `--text-h1`: `clamp(2.25rem, 4.5vw, 4rem)`
- `--text-h2`: `clamp(1.75rem, 3vw, 2.75rem)`
- `--text-body-lg`: `clamp(1.0625rem, 1.3vw, 1.25rem)`
- `--text-body`: `1rem` (`16px`)
- `--text-mono-sm`: `0.75rem` (`12px`)

---

## 4. Brand Identity & Monogram
- **Monogram**: Minimal architectural `SB` geometric mark (`36×36` viewBox) pairing a crisp Graphite frame with a Champagne Gold diagonal/horizon accent.
- **Primary Positioning**:
  - Eyebrow: `SUBHASH BERE · XR SOFTWARE ENGINEER`
  - Headline: `BUILDING WORLDS BEYOND REALITY.`
  - Supporting: `Where immersive technology meets human imagination.`
  - Subtitle: `XR Software Engineer · Immersive Experience Developer`

---

## 5. Motion & Surface Tokens
- **Easing**: `cubic-bezier(0.22, 1, 0.36, 1)` (cinematic deceleration)
- **Radii**: `2px` (editorial sharp), `12px` (cards), `999px` (pill actions)
- **Glass Surface**: `rgba(246, 244, 239, 0.74)` + `backdrop-filter: blur(14px)` + `1px solid rgba(220, 225, 227, 0.85)`
