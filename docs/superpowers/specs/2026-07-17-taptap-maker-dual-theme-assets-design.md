# TapTap Maker Dual Theme Asset Design

## Goal

Produce two editable, runtime-ready visual themes for the existing WorkBuddy
skin engine:

- `taptap-maker-paper`: a light paper-prototyping studio.
- `taptap-maker-pixel`: a dark pixel launch station.

Both themes use TapTap Maker branding and the Tarara mascot. They must remain
usable skins for the real WorkBuddy interface rather than flattened mockups.

## Rendering Boundary

Image assets contain environment art, Tarara, and decorative game-making
props. WorkBuddy continues to render navigation, text, controls, editors,
notifications, dialogs, and the composer. CSS renders panel opacity, borders,
focus states, theme colors, and responsive masking.

No generated image may contain an app sidebar, buttons, text fields, menus,
brand text, fake Chinese copy, or a simulated application window.

## Shared Assets

| Asset | Source | Runtime role |
| --- | --- | --- |
| `references/taptap-maker/taptap-logo.png` | User-supplied official reference | Exact logo source; never redrawn by image generation |
| `references/taptap-maker/tarara-reference.png` | User-supplied mascot reference | Identity and future avatar reference |
| `references/taptap-maker/brand-site.png` | User-supplied website reference | Palette and visual-language reference only |

The logo is overlaid by code if the final UI needs it. It is not baked into
the theme background.

## Runtime Theme Pack

Each theme pack ultimately contains:

```text
background.webp      # optimized runtime artwork
preview.jpg          # screenshot from the real themed WorkBuddy instance
theme.json           # palette, crop positions, tone, and metadata
source/
  background-master.png
  generation-prompt.md
```

The master PNG is kept for future edits. Runtime uses one WebP so injection
remains fast and compatible with the existing Forge-derived engine.

## WorkBuddy Safe Zones

Normalized coordinates refer to the complete application viewport:

- Sidebar: `x=0-22%`; background must stay nearly uniform.
- Welcome copy: `x=25-62%, y=22-47%`; low detail and strong tonal stability.
- Composer: `x=23-91%, y=46-68%`; no faces, text-like marks, or hard edges.
- Primary character: `x=74-100%, y=16-82%`.
- Bottom decorations: allowed at `y=78-100%`, but must not create high contrast
  beneath the composer.

## Light Theme: Paper Prototype Studio

### Visual Structure

- Soft white drafting-paper base with a faint square grid.
- Tarara sits at the far right drawing a small platform-level plan.
- Upper-right paper sketch and color swatches.
- Lower-right paper blocks, pencils, and small geometric game tokens.
- Lower-left only a few cropped sketch sheets; the central canvas stays quiet.

### Palette

- Canvas: `#F7FAFB`
- TapTap cyan: `#00D5C8`
- Maker purple: `#554BBE`
- Ink: `#172238`
- Mint: `#A9DCCF`
- Tarara warm accent: `#F4B54A`

## Dark Theme: Pixel Launch Station

### Visual Structure

- Deep ink-blue background with sparse pixel dust.
- Tarara and a play-test console occupy the far right.
- A compact pixel platform sits along the lower-right edge.
- Small sprite tiles may float above the character, away from the welcome copy.
- The center-left remains an uninterrupted dark work surface.

### Palette

- Canvas: `#071421`
- Panel: `#0E2433`
- TapTap cyan: `#00E1D3`
- Maker purple: `#7467E8`
- Text: `#F1F7FA`
- Status lime: `#A7D94C`

## Generation Strategy

Image-2 receives one production prompt per theme and generates only the
background master. The supplied multi-image edit path is currently unavailable,
so prompts describe Tarara's locked identity explicitly. Generated character
identity is reviewed against the source reference before any runtime integration.

If identity is not acceptable, the asset stays a concept and is not promoted.
Logo fidelity is independent because the model never renders the logo.

## Acceptance Criteria

- Landscape image suitable for `background-size: cover` at 16:10.
- No UI, logo, words, letters, numbers, watermarks, or text-like symbols.
- Tarara reads clearly at desktop scale and occupies only the right-side zone.
- Welcome and composer safe zones remain low-detail.
- Cropping from 16:10 to wider desktop ratios does not remove Tarara's face.
- Light and dark themes share character identity and TapTap cyan accents while
  remaining visually distinct.

