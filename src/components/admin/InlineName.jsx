import { useRef, useState } from 'react'

// 이름 바꾸기: 누르면 입력칸으로 바뀌고 Enter로 저장, Esc로 취소. onSave는 저장하고 성공하면 true를 돌려준다
export function InlineName({ value, label, onSave }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const done = useRef(false) // Enter로 저장하는 중이거나 끝난 뒤에 입력칸을 벗어나도 한 번 더 저장하지 않는다
  const handleOpen = () => { done.current = false; setDraft(value); setEditing(true) }
  const handleClose = () => { done.current = true; setEditing(false) }
  const handleSave = async () => {
    if (done.current) return
    const name = draft.trim()
    if (!name || name === value) { handleClose(); return }
    done.current = true
    if (await onSave(name)) setEditing(false)
    else done.current = false
  }
  if (!editing) return <button type="button" className="admin-inline-name" title={`${label} 이름 바꾸기`} onClick={handleOpen}>{value}</button>
  return (
    <input className="admin-inline-input" value={draft} aria-label={`${label} 새 이름`} maxLength={20} autoFocus
      onChange={(e) => setDraft(e.target.value)} onBlur={handleSave}
      onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); handleSave() } if (e.key === 'Escape') handleClose() }} />
  )
}
