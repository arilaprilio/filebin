# FileBin Design Direction

> Reading this as: temporary file-sharing web utility for everyday users and developers, in a bold paper-and-ink Neobrutalism style, dial ENERGY 2 / RHYTHM 2 / MOTION 2.

Dial: ENERGY 2 / RHYTHM 2 / MOTION 2

## Identity & Personality

FileBin is a fast, account-free file bin: drop files, share a link, download individually or as a ZIP, and let files expire in 7 days.

- **Character:** tactile, direct, and honest. Styled like stamped print stationery on warm paper rather than glossy SaaS glass.
- **Identity motif:** thick `2.5px` ink borders (`#111111`), crisp zero-blur offset shadows (`4px 4px 0 #111111`), and the rotated pink `Bin` stamp in the wordmark.
- **Focal point rule:** every screen has one primary focus. On Home, the upload dropzone is the hero; on `/b/[id]`, the file list and bin actions lead; on `/api-docs`, the endpoint reference leads; on `/admin`, active bins and storage controls lead.
- **Theme:** working light and dark modes with a navbar toggle, persisted in `localStorage` and initialized before first paint from user preference or `prefers-color-scheme`. Light mode is warm paper and ink; dark mode is warm charcoal (`#141311`) with crisp cream ink borders/shadows (`#F5EFE2`) and dark ink (`#111111`) preserved on all bright accent surfaces.

## Color Palette

Active palette is constrained to **2 core brand colors + 1 accent**, plus functional green for completion/download states and mode-specific paper/charcoal neutrals. All text pairings meet WCAG AA (4.5:1 normal text, 3:1 large text and UI boundaries) in both themes.

### Light Mode Neutrals
- `--color-cream: #FFF8EC` (page canvas, warm paper base)
- `--color-surface: #FFFFFF` (primary cards and inputs)
- `--color-surface-subtle: #F3EDE0` (disabled controls and subtle rows)
- `--color-ink: #111111` (primary text, borders, hard shadows; 18.8:1 on white)
- `--color-ink-muted: #4A4741` (secondary text on cream/white; 8.77:1 on `#FFF8EC`, 9.26:1 on `#FFFFFF`)
- `--color-error-text: #B91C1C` (inline form validation text; 6.47:1 on `#FFFFFF`, 6.13:1 on `#FFF8EC`)

### Dark Mode Neutrals (`html[data-theme="dark"]`)
- `--color-cream: #141311` (page canvas, warm deep charcoal)
- `--color-surface: #1F1E1B` (elevated card and input surface)
- `--color-surface-subtle: #2A2824` (disabled controls and subtle rows)
- `--color-ink: #F5EFE2` (primary text, borders, hard offset shadows; 16.20:1 on `#141311`, 14.55:1 on `#1F1E1B`)
- `--color-ink-muted: #C2BBAE` (secondary text on dark surfaces; 9.74:1 on `#141311`, 8.74:1 on `#1F1E1B`)
- `--color-error-text: #FCA5A5` (inline form validation text; 9.78:1 on `#141311`, 8.78:1 on `#1F1E1B`)

### Core Brand Colors, Accent & On-Accent Text (both themes)
- `--color-neo-yellow: #FFD23F` (primary highlight, primary CTA, active tab/chip, key bin header)
- `--color-neo-blue: #7AB8FF` (secondary structural surface for technical/owner/storage sections and ZIP download)
- `--color-neo-pink: #FF90E8` (deliberate brand accent in the `Bin` wordmark stamp, active drag state, and destructive/error actions)
- `--color-neo-green: #4ADE80` (functional success, upload completion, and direct download actions)
- `--color-on-accent: #111111` (primary text/icons on bright accent surfaces in both themes; 13.08:1 on yellow, 9.36:1 on pink)
- `--color-on-accent-soft: #2B2926` (secondary text on bright accent surfaces in both themes; 10.04:1 on yellow, 6.99:1 on blue, 7.19:1 on pink, 8.32:1 on green)

## Typography

- **Display (`--font-display`):** `Bricolage Grotesque` (800). Chunky, slightly quirky geometric proportions that match thick `2.5px` borders and give headings clear weight without looking like a generic SaaS template.
- **Body (`--font-body`):** `Space Grotesk` (400, 500, 700). Chosen to pair geometrically with `Bricolage Grotesque` while keeping filenames, URLs, byte sizes, and API metadata crisp and scannable.
- **Annotation (`--font-hand`):** `Caveat` (600). Used sparingly for short editorial sub-notes on secondary pages, never for critical instructions or small captions.
- **Monospace:** system monospace (`ui-monospace, Menlo, Consolas, monospace`) strictly for code samples, bin IDs, URLs, and keys.

## Layout, Rhythm & Radii

- **RHYTHM 2:** consistent neobrutalist surface language with deliberate layout breaks between sections.
  - Home pairs a compact headline with the full-width focal `UploadZone`, followed by an asymmetric feature breakdown (a primary highlight paired with a structured capability list) instead of a uniform 6-card grid.
  - Avoid nested bordered boxes where whitespace and typography can group content cleanly.
- **Background:** plain warm cream `#FFF8EC` with no repeating dot grid and no floating ambient canvas particles, keeping visual attention on the interactive upload area.
- **Radius scale:** `10px` (compact tags/switches), `12px` (inputs and small buttons), `14px` (standard buttons and file rows), `18px` (cards and dropzone), `999px` (strictly for real status badges and progress bars).
- **Hard shadows:** used as tactile elevation markers on interactive buttons and primary surface cards (`3px-6px` offset, `0` blur). Supporting list items inside a card stay flat with a crisp border.

## Motion & Accessibility

- **MOTION 2:** tactile press/hover shifts (`translate(-2px, -2px)` on hover, `translate(2px, 2px)` on active), drag-over feedback, real progress indicators, and the owner-approved footer animations: the scrolling diagonal tape marquee and rotating `BIN` outline wordmark (R-37 override: owner explicitly chose to keep both animations, paired with a shared pause/play control and `prefers-reduced-motion: reduce` per R-39).
- **No decorative idle loops elsewhere:** no floating badges, spinning dividers, pulsing static badges, drifting footer text, or continuous background particles.
- **Reduced motion:** all transitions and animations honor `prefers-reduced-motion: reduce`, including Framer Motion via `<MotionConfig reducedMotion="user">`.
- **Keyboard & focus:** every interactive control is a native `<button>` or `<a href>` (or has full keyboard semantics where unavoidable), shows `cursor: pointer` when enabled and `cursor: not-allowed` when disabled, and displays a high-contrast `3px solid #111111` (`#FFD23F` on dark surfaces) `:focus-visible` outline with `3px` offset.
- **Touch targets:** all interactive buttons, links, switches, and icon controls meet a `44px x 44px` minimum target area on touch viewports with spacing between adjacent controls.

## Icons & Copywriting

- **Icons:** use functional Lucide glyphs strictly where they clarify an action or state (upload, download, copy, QR, lock, trash). Do not use decorative AI icons (`Sparkle`, `Sparkles`, or `Zap` as generic filler). Decorative icons carry `aria-hidden="true"`.
- **Voice:** direct, factual, and human in both Indonesian (`id`) and English (`en`). State real limits and behavior (500MB max per file, 100 files per bin, 7-day auto-expiry, direct browser-to-Storj transfer). Avoid buzzwords ("Blazing Fast", "built different") and never use em dashes.
