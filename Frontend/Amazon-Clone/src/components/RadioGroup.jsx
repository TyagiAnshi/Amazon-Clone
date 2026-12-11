// One filter group where a single option is chosen; `options` are [value, label] pairs
export default function RadioGroup({ legend, name, options, value, onChange }) {
  return (
    <fieldset>
      <legend>{legend}</legend>
      {options.map(([v, label]) => (
        <label key={v} className="radio"><input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} /> {label}</label>
      ))}
    </fieldset>
  )
}
