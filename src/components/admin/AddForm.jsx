import { useState } from 'react'

export function AddForm({ placeholder, label, onAdd }) {
  const [name, setName] = useState('')
  return (
    <form className="admin-add" onSubmit={(e) => { e.preventDefault(); const n = name.trim(); if (n && onAdd(n)) setName('') }}>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder={placeholder} aria-label={label} maxLength={20} />
      <button type="submit" className="btn secondary" disabled={!name.trim()}>추가</button>
    </form>
  )
}
