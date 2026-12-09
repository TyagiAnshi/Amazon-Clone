const FALLBACK =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="100%" height="100%" fill="#f0f2f2"/><text x="50%" y="50%" fill="#888" font-family="Arial" font-size="18" text-anchor="middle">Image unavailable</text></svg>',
  )

// <img> with lazy loading, no referrer leak, and a placeholder if the image fails to load
export default function Img({ alt = '', ...props }) {
  const onError = (e) => {
    if (e.currentTarget.src !== FALLBACK) e.currentTarget.src = FALLBACK
  }
  return <img alt={alt} loading="lazy" referrerPolicy="no-referrer" onError={onError} {...props} />
}
