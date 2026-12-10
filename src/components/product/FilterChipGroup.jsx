/** options: 글자('블랙') 또는 { value, label }. 주소에 담긴 값과 비교하므로 value는 글자로 준다. */
export function FilterChipGroup({ title, name, options, selected, onToggle }) {
  if (options.length === 0) return null
  return (
    <fieldset className="filter-group">
      <legend>{title}</legend>
      <div className="filter-chips">
        {options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o)).map(({ value, label }) => (
          <label key={value} className="filter-chip">
            <input type="checkbox" name={name} className="sr" checked={selected.includes(value)} onChange={() => onToggle(value)} />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
