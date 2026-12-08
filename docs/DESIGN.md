# Smart Campus Bus Navigator — Design Specification

> **Stitch Project ID:** `392022332397664169`
> **Project Type:** Text to UI Pro
> **Visibility:** Private | **Device:** Desktop + Mobile
> **Created:** 2026-08-15 | **Last Updated:** 2026-08-15

---

## Table of Contents

1. [Brand & Style](#brand--style)
2. [Color System](#color-system)
3. [Typography](#typography)
4. [Grid System & Layout](#grid-system--layout)
5. [Spacing Scale](#spacing-scale)
6. [Border Radius / Shapes](#border-radius--shapes)
7. [Elevation & Depth](#elevation--depth)
8. [Component Library](#component-library)
9. [UI Screens & Wireframes](#ui-screens--wireframes)
10. [Design Assets](#design-assets)
11. [Canvas Layout (Wireframe Positions)](#canvas-layout-wireframe-positions)

---

## Brand & Style

The design system is engineered for a **Modern Corporate** aesthetic, prioritizing clarity, efficiency, and reliability for high-frequency campus navigation.

**Target Audience:** Students, faculty, and administrative staff who require immediate access to real-time data under time-sensitive conditions.

**Visual Principles:**
- Functional, high-legibility interface — no decorative gradients or glassmorphism
- Structured grid with ample whitespace
- High-contrast color palette for accessibility in various lighting (including outdoors)
- Professional, trustworthy tone
- Thin borders and subtle shadows for layered information hierarchy

---

## Color System

### Theme Configuration

| Property | Value |
|---|---|
| **Color Mode** | Light |
| **Color Variant** | Fidelity |
| **Override Primary** | `#173a5e` |
| **Override Secondary** | `#2e74b5` |
| **Override Tertiary** | `#f28c18` |
| **Override Neutral** | `#1e293b` |

### Brand Colors

| Role | Hex | Usage |
|---|---|---|
| **Deep Navy** | `#173A5E` | Headers, structural navigation, primary container |
| **Primary Blue** | `#2E74B5` | Primary actions, buttons (reserved strictly) |
| **Orange Accent** | `#F28C18` | ETAs, critical links, tertiary accent |
| **Dark Charcoal** | `#1E293B` | Neutral base, maximum body text legibility |

### Semantic Status Colors

| Status | Meaning | Usage |
|---|---|---|
| **Success Green** | Available | Available seats, routes on schedule |
| **Amber** | Moderate | Moderate crowding, minor delays |
| **Red-Orange** | Crowded | Crowded conditions |
| **Danger Red** | Full / Out of Service | Full capacity, out of service |

### Full Named Color Palette

#### Primary

| Token | Hex |
|---|---|
| `primary` | `#002444` |
| `on-primary` | `#ffffff` |
| `primary-container` | `#173a5e` |
| `on-primary-container` | `#85a4ce` |
| `inverse-primary` | `#a9c9f4` |
| `primary-fixed` | `#d2e4ff` |
| `primary-fixed-dim` | `#a9c9f4` |
| `on-primary-fixed` | `#001c37` |
| `on-primary-fixed-variant` | `#28486d` |

#### Secondary

| Token | Hex |
|---|---|
| `secondary` | `#0e61a1` |
| `on-secondary` | `#ffffff` |
| `secondary-container` | `#79b7fd` |
| `on-secondary-container` | `#00477b` |
| `secondary-fixed` | `#d1e4ff` |
| `secondary-fixed-dim` | `#9ecaff` |
| `on-secondary-fixed` | `#001d36` |
| `on-secondary-fixed-variant` | `#00497d` |

#### Tertiary

| Token | Hex |
|---|---|
| `tertiary` | `#391c00` |
| `on-tertiary` | `#ffffff` |
| `tertiary-container` | `#582e00` |
| `on-tertiary-container` | `#ee8914` |
| `tertiary-fixed` | `#ffdcc1` |
| `tertiary-fixed-dim` | `#ffb779` |
| `on-tertiary-fixed` | `#2e1500` |
| `on-tertiary-fixed-variant` | `#6c3a00` |

#### Surface & Background

| Token | Hex |
|---|---|
| `surface` | `#f9f9ff` |
| `surface-dim` | `#cfdaf2` |
| `surface-bright` | `#f9f9ff` |
| `surface-container-lowest` | `#ffffff` |
| `surface-container-low` | `#f0f3ff` |
| `surface-container` | `#e7eeff` |
| `surface-container-high` | `#dee8ff` |
| `surface-container-highest` | `#d8e3fb` |
| `surface-variant` | `#d8e3fb` |
| `surface-tint` | `#416086` |
| `on-surface` | `#111c2d` |
| `on-surface-variant` | `#43474e` |
| `inverse-surface` | `#263143` |
| `inverse-on-surface` | `#ecf1ff` |
| `background` | `#f9f9ff` |
| `on-background` | `#111c2d` |

#### Outline & Error

| Token | Hex |
|---|---|
| `outline` | `#73777f` |
| `outline-variant` | `#c3c6cf` |
| `error` | `#ba1a1a` |
| `on-error` | `#ffffff` |
| `error-container` | `#ffdad6` |
| `on-error-container` | `#93000a` |

---

## Typography

**Sole Typeface:** [Inter](https://fonts.google.com/specimen/Inter) — for all headline, body, and label text.

| Token | Font | Size | Weight | Line Height | Letter Spacing |
|---|---|---|---|---|---|
| `display` | Inter | 36px | 700 (Bold) | 44px | -0.02em |
| `headline-lg` | Inter | 28px | 700 (Bold) | 34px | -0.01em |
| `headline-lg-mobile` | Inter | 24px | 700 (Bold) | 30px | — |
| `headline-md` | Inter | 20px | 600 (Semi) | 28px | — |
| `headline-sm` | Inter | 16px | 600 (Semi) | 24px | — |
| `body-lg` | Inter | 18px | 400 (Regular) | 28px | — |
| `body-md` | Inter | 16px | 400 (Regular) | 24px | — |
| `body-sm` | Inter | 14px | 400 (Regular) | 20px | — |
| `label-md` | Inter | 12px | 600 (Semi) | 16px | 0.05em |
| `label-sm` | Inter | 11px | 500 (Medium) | 14px | — |

### Typography Usage Guidelines

- **`display`** — Map-view overlays, major dashboard totals
- **`headline-md`** — Standard card titles
- **`headline-sm` / `headline-md`** — Transit times (ETAs), bold weight for scannability
- **`label-md`** — Status badges & overhead metadata (uppercase + letter-spacing)

---

## Grid System & Layout

**Base Grid:** 8px

| Breakpoint | Layout | Details |
|---|---|---|
| **Mobile** | Single-column | 16px side margins; cards span full width minus margins |
| **Desktop / Dashboard** | 12-column fluid grid | Fixed 280px sidebar; main content area fluid |

### Layout Model

- **Fluid-fixed hybrid** — sidebars are fixed width, content area is fluid
- **12-column grid** for admin/dashboard interfaces
- **Single-column** for mobile student-facing views

---

## Spacing Scale

**Spacing Unit:** 8px | **Scale Factor:** 2×

| Token | Value |
|---|---|
| `xs` | 4px |
| `sm` | 8px |
| `md` | 16px |
| `lg` | 24px |
| `xl` | 32px |
| `unit` | 8px |
| `container-margin` | 16px |
| `gutter` | 16px |
| `touch-target-min` | 44px |

### Spacing Guidelines

- **`lg` (24px)** — Between unrelated sections
- **`md` (16px)** — Between related content within cards
- All interactive elements: minimum **44px height** (touch target)

---

## Border Radius / Shapes

| Token | Value | Usage |
|---|---|---|
| `sm` | 0.25rem (4px) | Small elements |
| `DEFAULT` | 0.5rem (8px) | Buttons, inputs |
| `md` | 0.75rem (12px) | Medium elements |
| `lg` | 1rem (16px) | Cards, containers, map overlays |
| `xl` | 1.5rem (24px) | Large elements |
| `full` | 9999px | Status badges (pill shape) |

### Shape Guidelines

- **Cards & Containers:** `rounded-lg` (16px) as default
- **Buttons & Inputs:** `rounded` (8px) for balanced, functional look
- **Badges:** Fully rounded / pill-shaped (`9999px`) to distinguish from functional UI

---

## Elevation & Depth

### Borders

- All cards and containers: **1px solid `#E2E8F0`**

### Shadows

- Elevated elements (active cards, modals): `0px 4px 12px rgba(30, 41, 59, 0.05)`

### Layering Hierarchy

| Level | Element | Background |
|---|---|---|
| **Level 0** | Page background | `#F8FAFC` |
| **Level 1** | Cards, main content | `#FFFFFF` |
| **Level 2** | Popovers, dropdowns, FABs | Shadow-elevated |

---

## Component Library

### Buttons

| Variant | Background | Text | Border | Height |
|---|---|---|---|---|
| **Primary** | `#2E74B5` (Primary Blue) | `#FFFFFF` | — | 44–48px |
| **Ghost** | Transparent | `#2E74B5` | 1px solid `#2E74B5` | 44–48px |

- Border radius: `0.5rem` (8px)

### Status Badges

- Typography: `label-md` (12px, 600 weight, 0.05em tracking, uppercase)
- Background: 10% opacity of the status color
- Text: 100% opacity of the status color
- Border radius: `9999px` (pill)

| Status | Text Color | Background |
|---|---|---|
| Available | Success Green | 10% Success Green |
| Moderate | Amber | 10% Amber |
| Crowded | Red-Orange | 10% Red-Orange |
| Full | Danger Red | 10% Danger Red |

### Cards

- Padding: **16px**
- Title: `headline-sm` typography
- Border: 1px solid `#E2E8F0`
- Border radius: `rounded-lg` (16px)
- Footer actions: separated by 1px light grey divider

### Timeline / Route Progress

- Line: **2px width**, Soft Grey color
- Completed stops: Primary Blue solid dots
- Upcoming stops: Hollow circles
- Current location: Blue Bus icon

### Input Fields

- Border: **1px solid `#CBD5E1`**
- Border radius: **8px**
- Focus state: border changes to Primary Blue with **2px glow**

### Sticky Navigation

- Background: **Deep Navy** (`#173A5E`)
- Logo: White Bus Icon + Map Pin
- Links: `label-md`, 60% white opacity → 100% on hover

### Admin Tables

- Style: No internal cell borders
- Row separator: **1px bottom border**
- Header row: Background Subtle (`#F8FAFC`), `label-md` typography

---

## UI Screens & Wireframes

### Desktop Screens (1280×1024 base)

| # | Screen ID | Title | Dimensions | Device | Animated |
|---|---|---|---|---|---|
| 1 | `cda4c5300fb84a25b3fe1766adc9f999` | Home - Smart Campus Bus | 2560×2388 | Desktop | No |
| 2 | `0574d44598fc4e18a0cb6bcd03f8d0a2` | Home - Smart Campus Bus (Animated) | 2560×2428 | Desktop | Yes |
| 3 | `ad2e3a50713f424ba7d471c6438fa284` | Track Bus 04 - Live | 2560×2048 | Desktop | No |
| 4 | `2561746242074c3ba3e502696ece8cc3` | Track Bus 04 - Live (Animated) | 2560×2048 | Desktop | Yes |
| 5 | `e5116f2954294bf1a3a4f0d01bb0a584` | All Buses - Directory | 2560×2048 | Desktop | No |
| 6 | `307a3282bcc94f0db90b99e91ba7afde` | Admin Login - Secure Access | 2560×2048 | Desktop | No |
| 7 | `6a83723eeb674378b5977526f72554b2` | Admin Dashboard - Fleet Overview | 2560×2048 | Desktop | No |
| 8 | `32821316ab0c4e0e9eebc0257a1f22ba` | Admin Dashboard - Fleet Overview (Animated) | 2560×2048 | Desktop | Yes |

### Mobile Screens (390px base width)

| # | Screen ID | Title | Dimensions | Device | Animated |
|---|---|---|---|---|---|
| 9 | `3b40ade2485f40b5bd106010d99a3584` | Track Bus 04 - Live (Mobile Fix) | 780×1768 | Mobile | No |
| 10 | `914a094a18d54fac824a4b910f9fe46d` | Admin Dashboard - Mobile | 780×3108 | Mobile | No |
| 11 | `5bc3d57d2a264d9799f1683c5f01a0f2` | Admin Dashboard - Mobile (Animated) | 780×3108 | Mobile | Yes |

### Document / PRD Screen

| # | Screen ID | Title | Type |
|---|---|---|---|
| 12 | `8934439793634e278d5dc7ef4362c17f` | Smart Campus Bus PRD | Markdown document |

---

## Design Assets

### Generated Image Assets

| # | Screen ID | Description | Dimensions |
|---|---|---|---|
| 1 | `dba7f5344416496d8e9d8b0e121912f3` | Bar chart — Bus occupancy distribution (Available, Moderate, Crowded, Full). Green/amber/red-orange/red palette. White background, Inter font, flat design. | 1376×768 |
| 2 | `c75f6f71c85a41bdbc66deb146b439c9` | Administrator profile avatar icon. Clean, minimalist. Deep navy blue and soft grey tones. | 1024×1024 |

### Design System Asset

| ID | Type | Dimensions |
|---|---|---|
| `assets/6721dc2292d746c48935b71a2e8df1d9` | Design System Instance | 960×540 |

---

## Canvas Layout (Wireframe Positions)

The following table documents the spatial arrangement of all screen instances on the Stitch canvas, useful for understanding the information architecture and screen flow:

| Screen | Canvas X | Canvas Y | Width | Height |
|---|---|---|---|---|
| Home - Smart Campus Bus | 1752 | -6 | 1280 | 1211 |
| Track Bus 04 - Live | 4324 | 0 | 1280 | 943 |
| All Buses - Directory | 3032 | 0 | 1280 | 805 |
| Track Bus 04 - Live (Mobile) | 5604 | 26 | 390 | 884 |
| Design System Asset | 664 | 0 | 960 | 540 |
| Smart Campus Bus PRD | 0 | 0 | 600 | 600 |
| Bus Occupancy Chart | 0 | 1461 | 512 | 286 |
| Admin Avatar | 576 | 1461 | 512 | 512 |
| Admin Login | 1152 | 1461 | 1280 | 1024 |
| Admin Dashboard - Fleet | 2496 | 1461 | 1280 | 1024 |
| Admin Dashboard - Mobile | 3840 | 1461 | 390 | 1551 |
| Home (Animated) | 0 | 3268 | 1280 | 1211 |
| Fleet Overview (Animated) | 1344 | 3268 | 1280 | 1024 |
| Track Bus (Animated) | 2688 | 3268 | 1280 | 943 |
| Admin Mobile (Animated) | 4032 | 3268 | 390 | 1551 |

### Canvas Flow Diagram

```mermaid
graph TD
    subgraph "Row 1 — Student-Facing (y ≈ 0)"
        PRD["Smart Campus Bus PRD"]
        DS["Design System"]
        HOME["Home"]
        BUSES["All Buses - Directory"]
        TRACK["Track Bus 04 - Live"]
        TRACK_M["Track Bus (Mobile)"]
    end

    subgraph "Row 2 — Admin & Assets (y ≈ 1461)"
        CHART["Occupancy Chart"]
        AVATAR["Admin Avatar"]
        LOGIN["Admin Login"]
        ADMIN["Admin Dashboard"]
        ADMIN_M["Admin Dashboard (Mobile)"]
    end

    subgraph "Row 3 — Animated Variants (y ≈ 3268)"
        HOME_A["Home (Animated)"]
        ADMIN_A["Fleet Overview (Animated)"]
        TRACK_A["Track Bus (Animated)"]
        ADMIN_MA["Admin Mobile (Animated)"]
    end

    HOME --> BUSES
    HOME --> TRACK
    TRACK --> TRACK_M
    LOGIN --> ADMIN
    ADMIN --> ADMIN_M
    HOME --> HOME_A
    ADMIN --> ADMIN_A
    TRACK --> TRACK_A
    ADMIN_M --> ADMIN_MA
```

---

## CSS Custom Properties Reference

Below is a ready-to-use CSS custom properties block derived from the design system:

```css
:root {
  /* ── Brand Colors ── */
  --color-deep-navy: #173a5e;
  --color-primary-blue: #2e74b5;
  --color-orange-accent: #f28c18;
  --color-dark-charcoal: #1e293b;

  /* ── Primary ── */
  --color-primary: #002444;
  --color-on-primary: #ffffff;
  --color-primary-container: #173a5e;
  --color-on-primary-container: #85a4ce;
  --color-inverse-primary: #a9c9f4;
  --color-primary-fixed: #d2e4ff;
  --color-primary-fixed-dim: #a9c9f4;
  --color-on-primary-fixed: #001c37;
  --color-on-primary-fixed-variant: #28486d;

  /* ── Secondary ── */
  --color-secondary: #0e61a1;
  --color-on-secondary: #ffffff;
  --color-secondary-container: #79b7fd;
  --color-on-secondary-container: #00477b;
  --color-secondary-fixed: #d1e4ff;
  --color-secondary-fixed-dim: #9ecaff;
  --color-on-secondary-fixed: #001d36;
  --color-on-secondary-fixed-variant: #00497d;

  /* ── Tertiary ── */
  --color-tertiary: #391c00;
  --color-on-tertiary: #ffffff;
  --color-tertiary-container: #582e00;
  --color-on-tertiary-container: #ee8914;
  --color-tertiary-fixed: #ffdcc1;
  --color-tertiary-fixed-dim: #ffb779;
  --color-on-tertiary-fixed: #2e1500;
  --color-on-tertiary-fixed-variant: #6c3a00;

  /* ── Surface ── */
  --color-surface: #f9f9ff;
  --color-surface-dim: #cfdaf2;
  --color-surface-bright: #f9f9ff;
  --color-surface-container-lowest: #ffffff;
  --color-surface-container-low: #f0f3ff;
  --color-surface-container: #e7eeff;
  --color-surface-container-high: #dee8ff;
  --color-surface-container-highest: #d8e3fb;
  --color-surface-variant: #d8e3fb;
  --color-surface-tint: #416086;
  --color-on-surface: #111c2d;
  --color-on-surface-variant: #43474e;
  --color-background: #f9f9ff;
  --color-on-background: #111c2d;
  --color-inverse-surface: #263143;
  --color-inverse-on-surface: #ecf1ff;

  /* ── Outline & Error ── */
  --color-outline: #73777f;
  --color-outline-variant: #c3c6cf;
  --color-error: #ba1a1a;
  --color-on-error: #ffffff;
  --color-error-container: #ffdad6;
  --color-on-error-container: #93000a;

  /* ── Typography ── */
  --font-family: 'Inter', sans-serif;

  --font-display: 700 36px/44px var(--font-family);
  --font-headline-lg: 700 28px/34px var(--font-family);
  --font-headline-lg-mobile: 700 24px/30px var(--font-family);
  --font-headline-md: 600 20px/28px var(--font-family);
  --font-headline-sm: 600 16px/24px var(--font-family);
  --font-body-lg: 400 18px/28px var(--font-family);
  --font-body-md: 400 16px/24px var(--font-family);
  --font-body-sm: 400 14px/20px var(--font-family);
  --font-label-md: 600 12px/16px var(--font-family);
  --font-label-sm: 500 11px/14px var(--font-family);

  /* ── Spacing ── */
  --spacing-unit: 8px;
  --spacing-xs: 4px;
  --spacing-sm: 8px;
  --spacing-md: 16px;
  --spacing-lg: 24px;
  --spacing-xl: 32px;
  --spacing-container-margin: 16px;
  --spacing-gutter: 16px;
  --spacing-touch-target-min: 44px;

  /* ── Border Radius ── */
  --radius-sm: 0.25rem;
  --radius-default: 0.5rem;
  --radius-md: 0.75rem;
  --radius-lg: 1rem;
  --radius-xl: 1.5rem;
  --radius-full: 9999px;

  /* ── Elevation ── */
  --border-card: 1px solid #e2e8f0;
  --border-input: 1px solid #cbd5e1;
  --shadow-elevated: 0px 4px 12px rgba(30, 41, 59, 0.05);
}
```

---

*This document was auto-generated from the Stitch project `Smart Campus Bus Navigator` (ID: `392022332397664169`) on 2026-08-15.*
