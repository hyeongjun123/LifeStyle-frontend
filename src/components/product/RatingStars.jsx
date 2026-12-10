export function RatingStars({ value }) {
  const full = Math.round(value)
  return <span className="stars-read" aria-hidden="true">{'★'.repeat(full)}<span>{'★'.repeat(5 - full)}</span></span>
}
