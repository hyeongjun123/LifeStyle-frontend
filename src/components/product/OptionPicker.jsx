import { won } from '../../utils/format.js'
import { colorsOf, optionsOfColor, pickColor } from '../../utils/productOptions.js'

// 색상을 고르면 그 색상의 사이즈(가구는 규격)만 보여 준다. 색상이 하나면 색상 고르기를, 옵션이 하나면 옵션 고르기를 생략한다.
// value·onChange는 { color, optionId }. name은 한 화면에 여러 개 있을 때 서로 구분하는 이름
export function OptionPicker({ name, clothes, options, value, onChange }) {
  const colors = colorsOf(options)
  const shown = optionsOfColor(options, value.color)
  const label = (o) => {
    if (clothes) return o.size
    return colors.length > 1 && o.label.startsWith(`${o.color} / `) ? o.label.slice(o.color.length + 3) : o.label
  }
  return (
    <>
      {colors.length > 1 && (
        <fieldset className="pd-option-set">
          <legend>색상</legend>
          <div className="size-grid">
            {colors.map((c) => (
              <label key={c.name} className={`option-chip${c.soldOut ? ' is-out' : ''}`}>
                <input type="radio" name={`${name}-color`} value={c.name} className="sr" disabled={c.soldOut}
                  checked={value.color === c.name} onChange={() => onChange(pickColor(options, c.name, value.optionId))} />
                <span>{c.name}</span>
                {c.soldOut && <span className="option-state">품절</span>}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {shown.length > 1 && (
        <fieldset className="pd-option-set">
          <legend>{clothes ? '사이즈' : '옵션'}</legend>
          <div className={clothes ? 'size-grid' : 'option-list'}>
            {shown.map((o) => (
              <label key={o.optionId} className={`option-chip${o.stock === 0 ? ' is-out' : ''}`}>
                <input type="radio" name={`${name}-option`} value={o.optionId} className="sr" disabled={o.stock === 0}
                  checked={value.optionId === o.optionId} onChange={() => onChange({ ...value, optionId: o.optionId })} />
                <span>{label(o)}</span>
                {o.extraPrice > 0 && <span className="muted">+{won(o.extraPrice)}</span>}
                {o.stock === 0 ? <span className="option-state">품절</span> : o.stock <= 3 && <span className="option-state low">{o.stock}개 남음</span>}
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </>
  )
}
