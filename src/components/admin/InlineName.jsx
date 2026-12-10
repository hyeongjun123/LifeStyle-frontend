import { useState } from 'react'

// 이름 바꾸기: 누르면 입력칸으로 바뀌고 Enter로 저장, Esc로 취소
export function InlineName({ value, label, onSave }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  if (!editing) return <button type="button" className="admin-inline-name" title={`${label} 이름 바꾸기`} onClick={() => { setDraft(value); setEditing(true) }}>{value}</button>
  const handleSave = () => {
    const name = draft.trim()
    if (!name || name === value) { setEditing(false); return }
    if (onSave(name)) setEditing(false)
  }
  return (
    <input className="admin-inline-input" value={draft} aria-label={`${label} 새 이름`} maxLength={20} autoFocus
      onChange={(e) => setDraft(e.target.value)} onBlur={handleSave}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSave() } if (e.key === 'Escape') setEditing(false) }} />
  )
}
