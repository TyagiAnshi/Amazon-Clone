export const formatDate = (iso, extraDays = 0) => {
  const d = new Date(iso)
  d.setDate(d.getDate() + extraDays)
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
}
