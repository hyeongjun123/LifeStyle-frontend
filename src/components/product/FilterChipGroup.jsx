export function FilterChipGroup({ title, name, options, selected, onToggle }) {
  if (options.length === 0) return null
  return (
    <fieldset className="filter-group">
      <legend>{title}</legend>
      <div className="filter-chips">
        {options.map((o) => (
          <label key={o} className="filter-chip">
            <input type="checkbox" name={name} className="sr" checked={selected.includes(o)} onChange={() => onToggle(o)} />
            <span>{o}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
