import { useState } from 'react'

// The filter sidebar. On narrow screens CSS hides it behind this button, so results are not pushed far down the page.
export default function FilterPanel({ children }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="btn filters-toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>{open ? 'Hide filters' : 'Show filters'}</button>
      <aside className={`filters${open ? ' open' : ''}`} aria-label="Filters">{children}</aside>
    </>
  )
}
