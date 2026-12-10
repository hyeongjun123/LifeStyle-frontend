import { useState } from 'react'
import MyHead from '../../components/MyHead.jsx'
import {
  addGroup, addTag, deleteGroup, deleteTag, renameGroup, renameTag, setTagEnabled, tagGroups, tagScopeLabel, tagUsage,
} from '../../data/sampleAdmin.js'

// M-06 태그 관리 (F-ADM-14). 의류·가구·공용 세 갈래로 분류와 태그를 자유롭게 추가·수정·사용 중지한다.
// 사용자 결정: 필수 분류 없음, 태그 개수 제한 없음 (F-ADM-15 필수 분류 지정은 쓰지 않음).
// API: GET/POST /api/admin/tags · PATCH /api/admin/tags/{tagId} { tagName, enabled } → 영향받은 상품 수
const scopes = ['clothes', 'furniture', 'common']
const scopeDesc = {
  clothes: '스타일·계절·핏·상황처럼 옷에만 붙는 분류예요.',
  furniture: '인테리어 스타일·공간·분위기처럼 가구에만 붙는 분류예요.',
  common: '색감·디자인 특징처럼 옷과 가구 모두에 붙는 분류예요.',
}

// 이름 바꾸기: 누르면 입력칸으로 바뀌고 Enter로 저장, Esc로 취소
function InlineName({ value, label, onSave }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  if (!editing) return <button type="button" className="admin-inline-name" title={`${label} 이름 바꾸기`} onClick={() => { setDraft(value); setEditing(true) }}>{value}</button>
  const save = () => {
    const name = draft.trim()
    if (!name || name === value) { setEditing(false); return }
    if (onSave(name)) setEditing(false)
  }
  return (
    <input className="admin-inline-input" value={draft} aria-label={`${label} 새 이름`} maxLength={20} autoFocus
      onChange={(e) => setDraft(e.target.value)} onBlur={save}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); save() } if (e.key === 'Escape') setEditing(false) }} />
  )
}

function AddForm({ placeholder, label, onAdd }) {
  const [name, setName] = useState('')
  return (
    <form className="admin-add" onSubmit={(e) => { e.preventDefault(); const n = name.trim(); if (n && onAdd(n)) setName('') }}>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder={placeholder} aria-label={label} maxLength={20} />
      <button type="submit" className="btn secondary" disabled={!name.trim()}>추가</button>
    </form>
  )
}

export default function AdminTagsPage() {
  const [scope, setScope] = useState('clothes')
  const [, setVersion] = useState(0)
  const [notice, setNotice] = useState({ text: '', error: false })
  const refresh = () => setVersion((v) => v + 1)
  // 결과를 안내하고, 성공하면 true
  const run = (result, okText) => {
    if (result.error) { setNotice({ text: result.error, error: true }); return false }
    setNotice({ text: okText + (result.affected ? ` 연결된 상품 ${result.affected}개의 AI 검색 데이터도 다시 맞춰요.` : ''), error: false })
    refresh()
    return true
  }
  const groups = tagGroups.filter((g) => g.scope === scope)

  return (
    <div className="my-sub admin-page">
      <MyHead eyebrow="Tags" title="태그 관리" desc="상품 카드에 #태그로 보이고, AI 검색이 상품을 고를 때도 써요." />

      <div className="list-tabs admin-scope-tabs" role="tablist" aria-label="태그 갈래">
        {scopes.map((s) => (
          <button key={s} type="button" role="tab" aria-selected={scope === s} onClick={() => { setScope(s); setNotice({ text: '' }) }}>
            {tagScopeLabel[s]} <span className="chip-count">{tagGroups.filter((g) => g.scope === s).length}</span>
          </button>
        ))}
      </div>
      <p className="muted admin-scope-desc">{scopeDesc[scope]} 상품을 편집할 때는 그 상품의 갈래와 공용 분류가 함께 나와요.</p>

      {notice.text && <p className={`notice${notice.error ? ' notice-error' : ''}`} role={notice.error ? 'alert' : 'status'}>{notice.text}</p>}

      <div className="admin-groups">
        {groups.map((g) => (
          <section key={g.groupId} className="admin-group" aria-label={`${g.name} 분류`}>
            <header>
              <h2><InlineName value={g.name} label="분류" onSave={(n) => run(renameGroup(g.groupId, n), `분류 이름을 ‘${n}’(으)로 바꿨어요.`)} /></h2>
              <span className="muted">태그 {g.tags.length}개</span>
              <button type="button" className="link admin-danger" onClick={() => {
                if (g.tags.length || window.confirm(`‘${g.name}’ 분류를 지울까요?`)) run(deleteGroup(g.groupId), `‘${g.name}’ 분류를 지웠어요.`)
              }}>분류 삭제</button>
            </header>
            <ul className="admin-tag-list">
              {g.tags.map((t) => {
                const used = tagUsage(t.tagId)
                return (
                  <li key={t.tagId} className={t.enabled ? '' : 'is-off'}>
                    <span className="admin-tag-name">#<InlineName value={t.name} label="태그" onSave={(n) => run(renameTag(t.tagId, n), `태그 이름을 ‘${n}’(으)로 바꿨어요.`)} /></span>
                    <span className="muted admin-tag-used">상품 {used}개</span>
                    {!t.enabled && <span className="admin-status is-STOPPED">사용 중지</span>}
                    <span className="admin-tag-actions">
                      <button type="button" className="link" onClick={() => {
                        const on = t.enabled // 바꾸기 전 상태로 문구를 정한다
                        run(setTagEnabled(t.tagId, !on), on ? `‘${t.name}’ 태그를 사용 중지했어요. 상품 카드와 새 상품 편집에서 빠져요.` : `‘${t.name}’ 태그를 다시 사용해요.`)
                      }}>
                        {t.enabled ? '사용 중지' : '다시 사용'}
                      </button>
                      <button type="button" className="link admin-danger" onClick={() => {
                        if (used || window.confirm(`‘${t.name}’ 태그를 지울까요?`)) run(deleteTag(t.tagId), `‘${t.name}’ 태그를 지웠어요.`)
                      }}>삭제</button>
                    </span>
                  </li>
                )
              })}
              {!g.tags.length && <li className="muted">아직 태그가 없어요.</li>}
            </ul>
            <AddForm placeholder="새 태그 이름" label={`${g.name}에 태그 추가`} onAdd={(n) => run(addTag(g.groupId, n), `‘${n}’ 태그를 추가했어요.`)} />
          </section>
        ))}
        <section className="admin-group admin-group-new" aria-label="분류 추가">
          <h2>새 분류</h2>
          <p className="muted">{tagScopeLabel[scope]} 갈래에 분류를 더해요. 예) 두께감, 신축성</p>
          <AddForm placeholder="새 분류 이름" label={`${tagScopeLabel[scope]} 분류 추가`} onAdd={(n) => run(addGroup(scope, n), `‘${n}’ 분류를 추가했어요.`)} />
        </section>
      </div>
      <p className="muted admin-foot-note">이름을 누르면 바로 고칠 수 있어요(Enter 저장, Esc 취소). 상품에 붙은 태그는 지우는 대신 사용 중지해 주세요.</p>
    </div>
  )
}
