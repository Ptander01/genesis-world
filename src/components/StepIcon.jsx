/** Skip-to-stop icon: a triangle against a bar, pointing back (-1) or on (1). */
export default function StepIcon({ dir }) {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"
      style={dir < 0 ? { transform: 'scaleX(-1)' } : undefined}>
      <path d="M1 0.5 L8 6 L1 11.5 Z M9 0.5 h2 v11 h-2 Z" fill="currentColor" />
    </svg>
  )
}
