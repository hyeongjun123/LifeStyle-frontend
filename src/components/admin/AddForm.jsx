import { useState } from 'react'

// onAdd는 저장하고 성공하면 true를 돌려준다. 실패하면 입력한 글자를 남긴다
export function AddForm({ placeholder, label, onAdd }) {
  const [name, setName] = useState('')
  const handleSubmit = async (e) => {
    e.preventDefault()
    const n = name.trim()
    if (n && await onAdd(n)) setName('')
  }
  return (
    <form className="admin-add" onSubmit={handleSubmit}>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder={placeholder} aria-label={label} maxLength={20} />
      <button type="submit" className="btn secondary" disabled={!name.trim()}>추가</button>
    </form>
  )
}
