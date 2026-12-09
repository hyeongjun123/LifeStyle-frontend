// 라벨 + 입력칸 + 오류/도움말. 오류 문구 id는 `${id}-error` (입력칸의 aria-describedby와 맞춘다)
export default function FormField({ id, label, error, hint, children }) {
  return (
    <div className={`form-field${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? <p id={`${id}-error`} className="field-error">{error}</p> : hint && <p className="field-hint">{hint}</p>}
    </div>
  )
}
