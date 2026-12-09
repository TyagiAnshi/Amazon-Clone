import { useEffect, useRef, useState } from 'react'

export default function Row({ children, className = '', autoplay = false }) {
  const ref = useRef()
  const paused = useRef(false)
  const [edge, setEdge] = useState({ start: true, end: false })

  const update = () => {
    const { scrollLeft, clientWidth, scrollWidth } = ref.current
    setEdge({ start: scrollLeft < 1, end: scrollLeft + clientWidth >= scrollWidth - 1 })
  }
  useEffect(update, [children])

  useEffect(() => {
    if (!autoplay || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => {
      const el = ref.current
      if (paused.current) return
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 1) el.scrollTo({ left: 0, behavior: 'smooth' })
      else el.scrollBy({ left: el.firstChild.offsetWidth + 12, behavior: 'smooth' })
    }, 5000)
    return () => clearInterval(id)
  }, [autoplay])

  const scroll = (dir) => ref.current.scrollBy({ left: dir * 500, behavior: 'smooth' })

  return (
    <div className="row-wrap" onMouseEnter={() => (paused.current = true)} onMouseLeave={() => (paused.current = false)}>
      <div ref={ref} className={`row ${className}`} onScroll={update}>{children}</div>
      {!edge.start && <button className="arrow prev" aria-label="Scroll left" onClick={() => scroll(-1)}>‹</button>}
      {!edge.end && <button className="arrow next" aria-label="Scroll right" onClick={() => scroll(1)}>›</button>}
    </div>
  )
}
