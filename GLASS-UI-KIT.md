# Glass UI Kit — the "tactile glass" look from Jesus's World

A portable description of this app's glassy, 3-D UI: raised glass panels,
recessed wells, pill controls that physically press in, a bevelled SVG material,
and a 3-D theme toggle. Hand this whole file to another agent.

> **Prompt for the receiving agent:** "Adopt the material system in
> GLASS-UI-KIT.md. Copy the token block into the project's global CSS, then build
> components only by referencing those tokens — never hard-code a shadow or a
> panel colour in a component. Keep every light-theme override. Swap the palette
> tokens (section 1a) to the new brand if needed; keep the lip / well / rail /
> sheen / bevel structure (section 1b) exactly as written."

---

## 0. The idea in one paragraph

Every surface is one of three physical things — **raised** (a pane of glass
sitting on the page: top highlight, bottom shade, outer cast shadow), **recessed**
(a groove cut into the surface: inner shadow on top, a faint lit lip on the
bottom), or **floating** (glass over content: translucent fill + backdrop blur).
All of that lives in a handful of CSS custom properties. Components never invent
shadows; they pick a token. The active / selected state is always the *pressed*
version of a control plus the gold accent. Every token has a parchment (light
theme) counterpart, so the depth inverts instead of turning into dark smudges.

---

## 1. Tokens (drop into global CSS)

### 1a. Palette + type — project-specific, retune freely

```css
:root {
  --bg:           #0e2017;   /* deep forest ground */
  --surface:      #16352a;
  --surface-2:    #1e4033;
  --surface-3:    #264b3c;
  --accent:       #c9a84c;   /* gold — the "on" colour */
  --accent-dim:   #7a6430;
  --accent-lt:    #e9c86c;
  --cream:        #eef0e2;   /* primary text */
  --cream-dim:    #a4b298;   /* secondary text */
  --muted:        #7c8c72;
  --border:       #2a5340;
  --border-lt:    #3a6650;

  --font-body:    'Lora', Georgia, serif;
  --font-display: 'Cinzel', serif;
  --font-serif:   'Cormorant Garamond', Georgia, serif;
}

[data-theme="light"] {
  --bg:           #f5f0e8;   /* parchment */
  --surface:      #ede7d9;
  --surface-2:    #e4ddd0;
  --surface-3:    #d9d1c2;
  --accent:       #a07828;
  --accent-dim:   #7a5c1e;
  --accent-lt:    #c9980e;
  --cream:        #2a2420;
  --cream-dim:    #5a5048;
  --muted:        #8a8070;
  --border:       #cec5b2;
  --border-lt:    #b8ae9e;
}
```

Fonts (Google Fonts) — note **Cinzel ships only 400/600/700**; asking for 500
silently falls back to 400:

```html
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;0,700;1,300;1,400;1,600;1,700&family=Cinzel:wght@400;600;700&family=Lora:ital,wght@0,400;0,500;1,400&display=swap" rel="stylesheet" />
```

### 1b. The material system — keep the structure exactly

```css
:root {
  /* ── Glass ── */
  --glass-bg:      rgba(14,32,23,0.60);
  --glass-blur:    blur(20px);
  --glass-shine:   rgba(255,255,255,0.06);   /* the 1px top catch-light */
  --glass-border:  rgba(255,255,255,0.07);

  /* Pill faces — a directional gradient reads as material, a flat fill as paint */
  --pill-bg:        linear-gradient(150deg, #1a3a2c 0%, #123023 50%, #0e2419 100%);
  --pill-bg-active: linear-gradient(150deg, #0c1e15 0%, #163628 50%, #1e4433 100%);

  /* ── Lips: the four states of a physical control ── */
  --lip-out:            /* raised: resting */
    -1px -1px 3px rgba(255,255,255,0.04),
     1px  1px 6px rgba(0,0,0,0.65),
    inset 0  1px 0 rgba(255,255,255,0.07),
    inset 0 -1px 0 rgba(0,0,0,0.40),
    inset 0  0   0 1px rgba(255,255,255,0.025);
  --lip-in:             /* pressed in: a container, or "down" */
    inset 0  3px 8px rgba(0,0,0,0.65),
    inset 0  1px 0 rgba(0,0,0,0.35),
    inset 0 -1px 0 rgba(255,255,255,0.03),
     0 1px 3px rgba(0,0,0,0.30);
  --lip-hover:          /* raised a touch further + faint gold bloom */
    -1px -1px 5px rgba(255,255,255,0.06),
     1px  1px 9px rgba(0,0,0,0.70),
    inset 0  1px 0 rgba(255,255,255,0.09),
    inset 0 -1px 0 rgba(0,0,0,0.45),
    inset 0  0   0 1px rgba(255,255,255,0.04),
    0 0 12px rgba(201,168,76,0.08);
  --lip-in-gold:        /* pressed AND selected */
    inset 0  3px 8px rgba(0,0,0,0.60),
    inset 0  1px 0 rgba(0,0,0,0.30),
    inset 0 -1px 0 rgba(201,168,76,0.05),
     0 0 12px rgba(201,168,76,0.15),
     0 0  4px rgba(201,168,76,0.08);

  /* ── Wells (recessed) and rails (raised chrome) ── */
  --well-bg:   rgba(4,13,9,0.62);
  --well-lip:
    inset 0  2px 5px rgba(0,0,0,0.55),
    inset 0  1px 0   rgba(0,0,0,0.40),
    inset 0 -1px 0   rgba(255,255,255,0.045);
  --rail-bg:   linear-gradient(180deg, rgba(28,55,41,0.85) 0%, rgba(15,33,23,0.92) 100%);
  --tip-bg:    rgba(9,22,15,0.96);          /* tooltip pills */

  /* ── SVG material light values (read through var() in gradients/filters) ── */
  --sheen-hi:  rgba(255,255,255,0.17);
  --sheen-mid: rgba(255,255,255,0.02);
  --sheen-lo:  rgba(0,0,0,0.14);
  --bevel-hi:   rgba(255,255,255,0.40);
  --bevel-hi-0: rgba(255,255,255,0);
  --bevel-lo-0: rgba(0,0,0,0);
  --bevel-lo:   rgba(0,0,0,0.45);
  --groove-shadow: rgba(0,0,0,0.60);
  --cast-shadow:   rgba(0,0,0,0.55);

  /* Film grain — one tiled fractal-noise tile */
  --grain: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><filter id='g'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='140' height='140' filter='url(%23g)'/></svg>");
}

[data-theme="light"] {
  /* Without these the dark pill/lip tokens leak into light mode and controls
     render dark-on-dark against the parchment. */
  --glass-bg:      rgba(245, 240, 232, 0.72);
  --glass-shine:   rgba(255, 255, 255, 0.55);
  --glass-border:  rgba(90, 80, 60, 0.18);
  --pill-bg:        linear-gradient(150deg, #f6f0e3 0%, #ece3d2 50%, #e0d6c4 100%);
  --pill-bg-active: linear-gradient(150deg, #d9d0bf 0%, #e6ddcc 50%, #efe8da 100%);
  --lip-out:
    -1px -1px 3px rgba(255,255,255,0.75),
     1px  1px 6px rgba(90,75,50,0.28),
    inset 0  1px 0 rgba(255,255,255,0.65),
    inset 0 -1px 0 rgba(120,100,70,0.18),
    inset 0  0   0 1px rgba(255,255,255,0.25);
  --lip-in:
    inset 0  3px 8px rgba(90,75,50,0.24),
    inset 0  1px 0 rgba(90,75,50,0.14),
    inset 0 -1px 0 rgba(255,255,255,0.45),
     0 1px 3px rgba(90,75,50,0.12);
  --lip-hover:
    -1px -1px 5px rgba(255,255,255,0.85),
     1px  1px 9px rgba(90,75,50,0.32),
    inset 0  1px 0 rgba(255,255,255,0.75),
    inset 0 -1px 0 rgba(120,100,70,0.20),
    inset 0  0   0 1px rgba(255,255,255,0.30),
    0 0 12px rgba(160,120,40,0.10);
  --lip-in-gold:
    inset 0  3px 8px rgba(90,75,50,0.20),
    inset 0  1px 0 rgba(90,75,50,0.12),
    inset 0 -1px 0 rgba(160,120,40,0.10),
     0 0 12px rgba(160,120,40,0.18),
     0 0  4px rgba(160,120,40,0.10);

  /* Wells darken with warm brown, not black; bevel highlight goes bright white */
  --well-bg:   rgba(120,102,74,0.15);
  --well-lip:
    inset 0  2px 5px rgba(90,75,50,0.20),
    inset 0  1px 0   rgba(90,75,50,0.12),
    inset 0 -1px 0   rgba(255,255,255,0.60);
  --rail-bg:   linear-gradient(180deg, rgba(250,246,238,0.88) 0%, rgba(230,222,208,0.92) 100%);
  --tip-bg:    rgba(248,244,236,0.97);

  --sheen-hi:  rgba(255,255,255,0.55);
  --sheen-mid: rgba(255,255,255,0.06);
  --sheen-lo:  rgba(90,75,50,0.13);
  --bevel-hi:   rgba(255,255,255,0.90);
  --bevel-hi-0: rgba(255,255,255,0);
  --bevel-lo-0: rgba(90,75,50,0);
  --bevel-lo:   rgba(90,75,50,0.32);
  --groove-shadow: rgba(90,75,50,0.32);
  --cast-shadow:   rgba(90,75,50,0.28);
}
```

Theme switching: set `document.documentElement.setAttribute('data-theme', 'light' | 'dark')`.

---

## 2. Component recipes

### 2a. Floating glass panel (side panels, filter drawers)

The multi-layer shadow is the whole effect: lit top edge, shaded bottom edge,
faint side bevels, then two outer drop shadows and a hairline.

```css
.glass-panel {
  background: linear-gradient(160deg, rgba(22,42,30,0.93) 0%, rgba(14,30,21,0.93) 60%, rgba(10,22,17,0.93) 100%);
  backdrop-filter: var(--glass-blur);
  -webkit-backdrop-filter: var(--glass-blur);
  border: 1px solid rgba(255,255,255,0.05);
  border-radius: 6px;
  box-shadow:
    inset 0  1px 0 rgba(255,255,255,0.09),   /* top catch-light   */
    inset 0 -1px 0 rgba(0,0,0,0.50),         /* bottom shade      */
    inset 1px 0 0 rgba(255,255,255,0.04),    /* left bevel        */
    inset -1px 0 0 rgba(0,0,0,0.25),         /* right bevel       */
    0 12px 40px rgba(0,0,0,0.65),            /* far cast          */
    0  3px 10px rgba(0,0,0,0.40),            /* near cast         */
    0 0 0 0.5px rgba(0,0,0,0.55);            /* hairline          */
}
```

### 2b. Glass card with a catch-light (dashboard cards)

```css
.card {
  --card-pad: 28px;
  background: var(--glass-bg);
  backdrop-filter: var(--glass-blur);
  -webkit-backdrop-filter: var(--glass-blur);
  border: 1px solid var(--glass-border);
  border-radius: 16px;
  box-shadow: var(--lip-out);
  padding: 26px var(--card-pad);
  position: relative;
  overflow: hidden;          /* the ::before rides the rounded corners */
}
.card::before {               /* 1px top shine, fading out at both ends */
  content: '';
  position: absolute; inset: 0 0 auto 0; height: 1px;
  background: linear-gradient(90deg, transparent, var(--glass-shine) 30%, var(--glass-shine) 70%, transparent);
  pointer-events: none;
}
/* Because the card is overflow:hidden, anything wider must scroll INSIDE it: */
.card-scrollx {
  overflow-x: auto;
  margin-inline: calc(-1 * var(--card-pad));
  padding-inline: var(--card-pad);
}
```

### 2c. Raised rail / console (header bars, bottom consoles)

```css
.rail {
  background: var(--rail-bg), var(--glass-bg);
  border-top: 2px solid var(--border-lt);
  box-shadow:
    inset 0  1px 0 var(--glass-shine),
    inset 0  0   0 1px rgba(255,255,255,0.02),
    inset 0 -1px 0 rgba(0,0,0,0.45),
    0 -6px 26px rgba(0,0,0,0.42);
  position: relative;
  overflow: hidden;
}
.rail::after {                /* film grain, so the surface has tooth */
  content: '';
  position: absolute; inset: 0;
  background-image: var(--grain);
  background-size: 140px 140px;
  opacity: 0.05;              /* straight alpha — see gotchas */
  pointer-events: none;
}
```

### 2d. Recessed well (tracks, scroll areas, lists)

```css
.well {
  background: var(--well-bg);
  box-shadow: var(--well-lip);
  border-radius: 6px;
}
```

### 2e. Segmented control — container pressed in, active segment raised

```css
.segmented {
  display: inline-flex; gap: 4px; padding: 4px;
  border-radius: 22px;
  background: var(--pill-bg-active);
  box-shadow: var(--lip-in);          /* the tray is cut into the surface */
}
.segmented a, .segmented button {
  font-family: var(--font-display);
  font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase;
  color: var(--cream-dim);
  padding: 7px 16px; border-radius: 16px;
  background: none; border: none; text-decoration: none; cursor: pointer;
  transition: color .2s ease, background .2s ease, box-shadow .2s ease;
}
.segmented a:hover, .segmented button:hover { color: var(--cream); }
.segmented .is-on {                    /* the chosen one rises out of the tray */
  color: var(--accent-lt);
  background: var(--pill-bg);
  box-shadow: var(--lip-out);
}
```

### 2f. Chip / pill button — rest → hover → pressed-and-selected

```css
.chip {
  font-family: var(--font-display);
  font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase;
  padding: 8px 16px; border-radius: 18px; border: none; cursor: pointer;
  background: var(--pill-bg);
  box-shadow: var(--lip-out);
  color: var(--cream-dim);
  transition: color .2s ease, box-shadow .2s ease, transform .15s ease;
}
.chip:hover { color: var(--cream); box-shadow: var(--lip-hover); transform: translateY(-1px); }
.chip.is-on {
  background: var(--pill-bg-active);
  box-shadow: var(--lip-in-gold);      /* pushed in, glowing gold */
  color: var(--accent-lt);
  font-weight: 600;
}
```

### 2g. Small label / eyebrow

```css
.eyebrow {
  font-family: var(--font-display);
  font-size: 10px; font-weight: 600;
  letter-spacing: 4px; text-transform: uppercase;
  color: var(--accent-dim);
}
/* Headings: Cinzel at weight 400 reads refined; 700 + wide tracking reads "stamped". */
h1, h2 { font-family: var(--font-display); font-weight: 400; letter-spacing: 0.3px; color: var(--cream); }
```

---

## 3. SVG material (when a surface is an SVG, not a div)

SVG can't take `box-shadow`, so the same ideas are rebuilt as paint servers and
filters. Emit one `<MaterialDefs id="…">` per SVG and reference it.

```jsx
// MaterialDefs.jsx — ids are document-scoped: give every SVG its own `id` prefix.
export default function MaterialDefs({ id }) {
  return (
    <defs>
      {/* sheen — face gradient: lit top, shadowed base */}
      <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%"   stopColor="var(--sheen-hi)" />
        <stop offset="46%"  stopColor="var(--sheen-mid)" />
        <stop offset="100%" stopColor="var(--sheen-lo)" />
      </linearGradient>
      {/* bevel — STROKE gradient. Two transparent stops at the midpoint so the
          fade doesn't pass through a muddy grey band. */}
      <linearGradient id={`${id}-bevel`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%"   stopColor="var(--bevel-hi)" />
        <stop offset="44%"  stopColor="var(--bevel-hi-0)" />
        <stop offset="56%"  stopColor="var(--bevel-lo-0)" />
        <stop offset="100%" stopColor="var(--bevel-lo)" />
      </linearGradient>
      {/* dome — radial sheen for round marks, off-centre highlight */}
      <radialGradient id={`${id}-dome`} cx="36%" cy="26%" r="76%">
        <stop offset="0%"   stopColor="var(--sheen-hi)" />
        <stop offset="52%"  stopColor="var(--sheen-mid)" />
        <stop offset="100%" stopColor="var(--sheen-lo)" />
      </radialGradient>
      {/* cast — lifts a mark off its track */}
      <filter id={`${id}-cast`} x="-60%" y="-60%" width="220%" height="220%">
        <feDropShadow dx="0" dy="1.2" stdDeviation="1.4" style={{ floodColor: 'var(--cast-shadow)' }} />
      </filter>
      {/* groove — inner shadow for recessed tracks */}
      <filter id={`${id}-groove`} x="-30%" y="-80%" width="160%" height="260%">
        <feOffset in="SourceAlpha" dx="0" dy="1.1" result="off" />
        <feGaussianBlur in="off" stdDeviation="1.3" result="blur" />
        <feComposite in="SourceAlpha" in2="blur" operator="out" result="cut" />
        <feFlood style={{ floodColor: 'var(--groove-shadow)' }} result="col" />
        <feComposite in="col" in2="cut" operator="in" result="ring" />
        <feComposite in="ring" in2="SourceGraphic" operator="over" />
      </filter>
    </defs>
  )
}

// material.js — keep helpers out of the component file (react-refresh rule)
export const mat = (id) => ({
  sheen: `url(#${id}-sheen)`, bevel: `url(#${id}-bevel)`, dome: `url(#${id}-dome)`,
  cast: `url(#${id}-cast)`,   groove: `url(#${id}-groove)`,
})
// Shrink a rect so the bevel stroke sits INSIDE the shape's outline (mirrors the CSS inset lip)
export const bevelRect = ({ x, y, w, h, rx }, inset = 0.6) => ({
  x: x + inset, y: y + inset, w: Math.max(0, w - inset * 2), h: Math.max(0, h - inset * 2), rx: Math.max(0, rx - inset),
})
```

Usage — a raised capsule sitting in a grooved track:

```jsx
const m = mat('tl')
const bar = { x: 20, y: 10, w: 200, h: 16, rx: 8 }
const b = bevelRect(bar)

<svg viewBox="0 0 240 36">
  <MaterialDefs id="tl" />
  {/* recessed track */}
  <rect x="10" y="8" width="220" height="20" rx="10" fill="var(--well-bg)" filter={m.groove} />
  {/* raised inlay: colour, then sheen over it, then the bevel edge */}
  <g filter={m.cast}>
    <rect x={bar.x} y={bar.y} width={bar.w} height={bar.h} rx={bar.rx} fill="var(--accent)" />
    <rect x={bar.x} y={bar.y} width={bar.w} height={bar.h} rx={bar.rx} fill={m.sheen} />
    <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={b.rx}
          fill="none" stroke={m.bevel} strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
  </g>
  {/* a round knob */}
  <circle cx="220" cy="18" r="7" fill="var(--accent)" filter={m.cast} />
  <circle cx="220" cy="18" r="7" fill={m.dome} />
</svg>
```

---

## 4. Signature piece — the 3-D theme toggle

```jsx
// ThemeToggle.jsx
import { useState } from 'react'

export default function ThemeToggle({ theme, onToggle }) {
  const [pressed, setPressed] = useState(false)
  const isDark = theme === 'dark'
  function handleClick() {
    setPressed(true)
    setTimeout(() => { onToggle(); setTimeout(() => setPressed(false), 400) }, 140)
  }
  return (
    <div className={`tt-wrap${isDark ? '' : ' tt-wrap--light'}`}>
      <div className="tt-glow-wide" /><div className="tt-glow-mid" /><div className="tt-glow-core" />
      <button className={`tt${isDark ? '' : ' tt--light'}${pressed ? ' tt--pressed' : ''}`}
              onClick={handleClick} aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>
        <span className="tt-track">
          <span className="tt-recess" />
          <span className="tt-floor-glow" />
          <span className="tt-knob">
            <span className={`tt-icon${isDark ? ' tt-icon--visible' : ''}`}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.22)"
                   strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
              </svg>
            </span>
            <span className={`tt-icon${isDark ? '' : ' tt-icon--visible'}`}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="rgba(100,90,75,0.25)"
                   strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="5"/>
                <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
              </svg>
            </span>
            <span className="tt-knob-spec" />
          </span>
          <span className="tt-rim" />
        </span>
      </button>
      <div className="tt-shadow" />
    </div>
  )
}
```

```css
.tt-wrap { flex-shrink: 0; position: relative; perspective: 600px; }

.tt-glow-wide, .tt-glow-mid, .tt-glow-core {
  position: absolute; pointer-events: none; border-radius: 50%;
  opacity: 0; transition: opacity 1.2s ease;
}
.tt-wrap--light .tt-glow-wide, .tt-wrap--light .tt-glow-mid, .tt-wrap--light .tt-glow-core { opacity: 1; }
.tt-glow-wide { inset: -40px -50px; background: radial-gradient(ellipse at 52% 50%, rgba(255,232,190,0.22) 0%, transparent 65%); filter: blur(20px); }
.tt-glow-mid  { inset: -18px -22px; background: radial-gradient(ellipse at 52% 52%, rgba(255,240,200,0.35) 0%, transparent 60%); filter: blur(10px); }
.tt-glow-core { inset: -4px -6px;   background: radial-gradient(ellipse at 52% 55%, rgba(255,248,230,0.4) 0%, transparent 65%); filter: blur(4px); }

.tt {
  position: relative; display: block; width: 58px; height: 26px;
  background: none; border: none; padding: 0; cursor: pointer;
  transform: perspective(600px) rotateX(7deg);
  transform-style: preserve-3d;
  transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.tt:hover    { transform: perspective(600px) rotateX(4deg) rotateY(-1deg) scale(1.04); }
.tt--pressed { transform: perspective(600px) rotateX(1deg) scale(0.97) !important; }

.tt-track {
  position: absolute; inset: 0; border-radius: 13px; display: block;
  background: linear-gradient(150deg, #1e1e24 0%, #131317 40%, #0c0c0f 100%);
  box-shadow: inset 0 3px 10px rgba(0,0,0,0.85), inset 0 -1px 3px rgba(255,255,255,0.025),
              0 10px 36px rgba(0,0,0,0.7), 0 3px 8px rgba(0,0,0,0.45);
  transition: background 0.8s ease, box-shadow 0.8s ease;
}
.tt--light .tt-track {
  background: linear-gradient(150deg, #eceae5 0%, #e2dfd9 40%, #d6d3cc 100%);
  box-shadow: inset 0 2px 8px rgba(0,0,0,0.09), inset 0 -3px 8px rgba(255,255,255,0.88),
              0 10px 36px rgba(0,0,0,0.07), 0 3px 8px rgba(0,0,0,0.04), 0 0 60px rgba(255,232,190,0.08);
}
.tt-recess {
  position: absolute; inset: 13% 4.5%; border-radius: 9px; display: block;
  background: linear-gradient(180deg, #060608 0%, #0c0c10 50%, #090909 100%);
  box-shadow: inset 0 4px 16px rgba(0,0,0,0.95), inset 0 -1px 3px rgba(255,255,255,0.01);
  transition: background 0.8s ease, box-shadow 0.8s ease;
}
.tt--light .tt-recess {
  background: linear-gradient(180deg, #c8c5bf 0%, #d4d1cb 50%, #dedbd5 100%);
  box-shadow: inset 0 4px 16px rgba(0,0,0,0.14), inset 0 -2px 8px rgba(255,255,255,0.7);
}
.tt-floor-glow {
  position: absolute; bottom: 9%; left: 8%; right: 8%; height: 10%; border-radius: 4px; display: block;
  opacity: 0; filter: blur(3px); transition: opacity 0.9s ease;
  background: linear-gradient(90deg, transparent 3%, rgba(255,228,175,0.5) 25%, rgba(255,238,200,0.75) 50%, rgba(255,228,175,0.5) 75%, transparent 97%);
}
.tt--light .tt-floor-glow { opacity: 0.55; }
.tt-rim {
  position: absolute; inset: 0; border-radius: 13px; display: block; pointer-events: none;
  box-shadow: inset 0 0 0 1px rgba(255,255,255,0.03); transition: box-shadow 0.8s ease;
}
.tt--light .tt-rim { box-shadow: inset 0 0 0 1px rgba(255,255,255,0.18); }

.tt-knob {
  position: absolute; top: 13%; left: 5%; width: 42%; bottom: 13%; border-radius: 8px; display: block;
  background: linear-gradient(150deg, #303036 0%, #252428 35%, #1b1a1e 100%);
  box-shadow: 0 6px 20px rgba(0,0,0,0.7), 0 2px 6px rgba(0,0,0,0.5),
              inset 0 1px 3px rgba(255,255,255,0.045), inset 0 -2px 4px rgba(0,0,0,0.4);
  transition: left 0.5s cubic-bezier(0.34, 1.3, 0.64, 1), background 0.8s ease, box-shadow 0.8s ease;
}
.tt--light .tt-knob {
  left: 53%;
  background: linear-gradient(150deg, #f7f5f1 0%, #eceae5 35%, #e2dfe9 100%);
  box-shadow: 0 6px 22px rgba(0,0,0,0.11), 0 2px 7px rgba(0,0,0,0.06),
              inset 0 3px 6px rgba(255,255,255,0.95), inset 0 -2px 5px rgba(0,0,0,0.035), 0 0 30px rgba(255,232,190,0.06);
}
.tt--pressed .tt-knob { transform: translateY(1.5px); }
.tt-knob-spec {
  position: absolute; inset: 0; border-radius: 8px; display: block; pointer-events: none;
  background: linear-gradient(135deg, rgba(255,255,255,0.04) 0%, transparent 40%, rgba(0,0,0,0.12) 100%);
  transition: background 0.8s ease;
}
.tt--light .tt-knob-spec { background: linear-gradient(135deg, rgba(255,255,255,0.68) 0%, transparent 40%, rgba(0,0,0,0.01) 100%); }
.tt-icon {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  opacity: 0; transform: scale(0.4) rotate(120deg); pointer-events: none;
  transition: opacity 0.6s ease, transform 0.6s ease;
}
.tt-icon--visible { opacity: 1; transform: scale(1) rotate(0deg); }
.tt-shadow {
  position: absolute; bottom: -5px; left: 10%; right: 10%; height: 8px; border-radius: 50%;
  background: rgba(0,0,0,0.5); filter: blur(8px); pointer-events: none; opacity: 0.6;
  transition: opacity 0.8s ease, background 0.8s ease;
}
.tt-wrap--light .tt-shadow { background: rgba(0,0,0,0.07); opacity: 0.5; }
```

---

## 5. Rules and gotchas (each one was a real bug here)

1. **Components reference tokens; they never define colours or shadows.**
   A colour that exists only inside a `[data-theme]` block never applies in the
   other theme — the classic unreadable-panel bug.
2. **Redefine pill/lip tokens for light theme.** Forget them and the dark pills
   leak through, rendering dark-on-dark on parchment.
3. **Grain is straight alpha (~0.05), not a blend mode.** `overlay` and
   `soft-light` cancel out on a surface this dark and the texture vanishes.
4. **Don't `backdrop-filter` a large animated surface over a flat background.**
   The blur is invisible there but forces a compositing pass every frame.
5. **Bevel gradients need two transparent stops at the midpoint** (44% / 56%),
   each matching its own side, or the fade passes through a grey band.
6. **SVG `id`s are document-scoped.** Every inline SVG needs its own defs prefix,
   and a component rendered many times needs a per-instance one.
7. **Stretched SVGs** (`preserveAspectRatio="none"`): give strokes
   `vector-effect: non-scaling-stroke` so line widths stay true screen pixels.
8. **Cards are `overflow: hidden`** (for the catch-light). Wide content must
   scroll inside its own `overflow-x: auto` wrapper or it is simply unreachable.
9. **Selected = pressed + gold.** Never signal "on" with colour alone; the
   control should sink (`--lip-in` / `--lip-in-gold`) as well as light up.
10. **Cinzel is 400/600/700 only.** Use 400 for headings (refined), uppercase +
    wide tracking only for small eyebrows and labels.
