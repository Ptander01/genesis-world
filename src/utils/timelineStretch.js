/**
 * The overview and the place row are drawings stretched to fill their pane
 * (preserveAspectRatio="none"), so a taller pane would pull their type and dots out
 * of shape. This measures the stretch, height over width, and leaves it on the svg
 * as --tl-k; `.tl-true` in index.css scales a mark by it to stand true again.
 */
export function measureStretch(svg) {
  const { width, height } = svg.getBoundingClientRect()
  const vb = svg.viewBox.baseVal
  if (!width || !height || !vb?.width || !vb.height) return null
  const k = (height / vb.height) / (width / vb.width)
  svg.style.setProperty('--tl-k', k.toFixed(4))
  return k
}

/** Keeps --tl-k right as the svg changes size. Also works as a ref callback. */
export function trackStretch(svg, onChange) {
  if (!svg) return undefined
  const run = () => {
    const k = measureStretch(svg)
    if (k) onChange?.(k)
  }
  run()
  const ro = new ResizeObserver(run)
  ro.observe(svg)
  return () => ro.disconnect()
}
