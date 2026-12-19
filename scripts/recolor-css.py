#!/usr/bin/env python3
"""One-off palette migration from Jesus's World (forest green + leftover Paul's
World navy) to Genesis World (oxblood / crimson, gold "on").

  python3 scripts/recolor-css.py src/index.css src/styles/*.css

Run once at the reskin; kept for the record of what it did, not to be re-run.
Rules, by the colour's own hue, so nothing depends on where it sits:
  - neutral black/white (shadows, highlights) — untouched
  - the old gold accent (201,168,76 and kin) → the new gold (212,168,90)
  - the old light-theme gold (160,120,40) → crimson (142,31,43): gold reads
    olive on parchment, so the light theme's "on" is crimson
  - green and navy chrome (hue 90–250) → the same lightness at hue 352
    (oxblood), saturation eased so dark surfaces stay dark rather than red
  - warm parchment neutrals (hue 30–55, low saturation, light) → hue −12, so
    they sit on the new pinker parchment ground
"""
import re, sys, colorsys

GOLD = {(201,168,76):(212,168,90),(233,200,108):(240,200,120),(122,100,48):(138,102,48),
        (160,120,40):(142,31,43),(201,152,14):(179,49,63),(122,92,30):(110,24,33)}

def remap(r, g, b):
    if (r, g, b) in GOLD: return GOLD[(r, g, b)]
    h, l, s = colorsys.rgb_to_hls(r/255, g/255, b/255)
    hd = h * 360
    if s < 0.06 or (r == g == b): return (r, g, b)               # neutral
    if 90 <= hd <= 250:                                          # green / teal / navy
        nh, ns = 352/360, min(s, 0.55) * 0.9
        nr, ng, nb = colorsys.hls_to_rgb(nh, l, ns)
        return tuple(round(c*255) for c in (nr, ng, nb))
    if 30 <= hd <= 55 and s < 0.45 and l > 0.45:                 # parchment
        nr, ng, nb = colorsys.hls_to_rgb((hd-12)/360, l, s)
        return tuple(round(c*255) for c in (nr, ng, nb))
    return (r, g, b)

def sub_rgba(m):
    parts = [p.strip() for p in m.group(2).split(',')]
    r, g, b = (int(float(x)) for x in parts[:3])
    nr, ng, nb = remap(r, g, b)
    if (nr, ng, nb) == (r, g, b): return m.group(0)
    sep = ', ' if ', ' in m.group(2) else ','
    return f"{m.group(1)}({sep.join([str(nr), str(ng), str(nb)] + parts[3:])})"

def sub_hex(m):
    h = m.group(1)
    if len(h) == 3: h = ''.join(c*2 for c in h)
    r, g, b = int(h[0:2],16), int(h[2:4],16), int(h[4:6],16)
    nr, ng, nb = remap(r, g, b)
    if (nr, ng, nb) == (r, g, b): return m.group(0)
    return '#%02x%02x%02x' % (nr, ng, nb)

for path in sys.argv[1:]:
    src = open(path).read()
    out = re.sub(r'(rgba?)\(([0-9 ,.]+)\)', sub_rgba, src)
    out = re.sub(r'#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b(?![0-9a-fA-F-])', sub_hex, out)
    n = sum(1 for a, b in zip(src.splitlines(), out.splitlines()) if a != b)
    open(path, 'w').write(out)
    print(f'{path}: {n} lines changed')
