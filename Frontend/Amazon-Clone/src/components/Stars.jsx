export default function Stars({ rating }) {
  const n = Math.max(0, Math.min(5, Math.round(rating) || 0))
  return (
    <span className="stars" role="img" aria-label={`${n} out of 5 stars`}>
      {'★'.repeat(n).padEnd(5, '☆')}
    </span>
  )
}
