// Filter groups that no product data backs yet: listed so the sidebar matches the reference, but they cannot be used
export default function DisabledFilters({ groups }) {
  return (
    <>
      <p className="muted">The groups below are not connected to products in the demo.</p>
      {groups.map((g) => (
        <details key={g.title}>
          <summary>{g.title}</summary>
          {g.options.map((o) => <label key={o} className="radio"><input type="checkbox" disabled /> {o}</label>)}
        </details>
      ))}
    </>
  )
}
