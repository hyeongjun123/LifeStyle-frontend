import { useRef, useState } from 'react'
import { createTag, fetchTagGroups, renameTag, setTagEnabled } from '../../api/adminTagApi.js'
import { useCart } from '../../cart/cartStore.js'
import { AddForm } from '../../components/admin/AddForm.jsx'
import { InlineName } from '../../components/admin/InlineName.jsx'
import { LoadState } from '../../components/common/LoadState.jsx'
import { MyHead } from '../../components/common/MyHead.jsx'
import { sampleTagApi, sampleTagGroups, tagScopeLabel } from '../../data/sampleAdmin.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'

// M-06 태그 관리 (F-ADM-14). 의류·가구·공용 세 갈래로 나눠 태그를 추가·수정·사용 중지한다.
// 사용자 결정: 필수 분류 없음, 태그 개수 제한 없음 (F-ADM-15 필수 분류 지정은 쓰지 않음).
// 서버에는 태그 삭제와 분류 추가·수정·삭제 API가 없어서, 그 버튼은 개발용 샘플 로그인에서만 보인다 (work.addGroup 등이 있을 때).
const serverTagApi = { addTag: createTag, renameTag, setTagEnabled }
const scopes = ['clothes', 'furniture', 'common']
const scopeDesc = {
  clothes: '스타일·계절·핏·상황처럼 옷에만 붙는 분류예요.',
  furniture: '인테리어 스타일·공간·분위기처럼 가구에만 붙는 분류예요.',
  common: '색감·디자인 특징처럼 옷과 가구 모두에 붙는 분류예요.',
}

function failureText(error) {
  if (error.status === 0 || error.status >= 500) return '처리 결과를 확인하지 못했어요. 잠시 후 목록을 확인해 주세요.'
  if (error.code === 'DUPLICATE_TAG') return '이 분류에 같은 이름의 태그가 있어요.'
  return error.errors?.[0]?.message ?? error.message
}

export default function AdminTagsPage() {
  const [scope, setScope] = useState('clothes')
  const [version, setVersion] = useState(0) // 바꾼 뒤 올리면 목록을 다시 불러온다
  const [notice, setNotice] = useState({ text: '', error: false })
  const sending = useRef(false) // 빠르게 두 번 눌러도 한 번만 보낸다
  const work = useCart().source === 'sample' ? sampleTagApi : serverTagApi
  const request = useMemberRequest({ version }, fetchTagGroups, sampleTagGroups)

  // 보내고 결과를 안내한 뒤 목록을 새로 불러온다. 성공하면 true
  const run = async (send, okText) => {
    if (sending.current) return false
    sending.current = true
    try {
      const result = await send()
      const affected = result?.affected ? ` 연결된 상품 ${result.affected}개에 반영돼요.` : ''
      const resync = result?.resync ? ` 그중 ${result.resync}개는 AI 검색 데이터도 다시 만들어요.` : ''
      setNotice({ text: okText + affected + resync, error: false })
      setVersion((v) => v + 1)
      return true
    } catch (error) {
      setNotice({ text: failureText(error), error: true })
      if (error.status === 404) setVersion((v) => v + 1) // 다른 창에서 없어진 태그나 분류
      return false
    } finally {
      sending.current = false
    }
  }
  const tagGroups = request.data
  const countOf = (s) => tagGroups?.filter((g) => g.scope === s).length ?? '–'
  const groups = tagGroups?.filter((g) => g.scope === scope)

  return (
    <div className="my-sub admin-page">
      <MyHead eyebrow="Tags" title="태그 관리" desc="상품 카드에 #태그로 보이고, AI 검색이 상품을 고를 때도 써요." />

      <div className="list-tabs admin-scope-tabs" role="tablist" aria-label="태그 갈래">
        {scopes.map((s) => (
          <button key={s} type="button" role="tab" aria-selected={scope === s} onClick={() => { setScope(s); setNotice({ text: '' }) }}>
            {tagScopeLabel[s]} <span className="chip-count">{countOf(s)}</span>
          </button>
        ))}
      </div>
      <p className="muted admin-scope-desc">{scopeDesc[scope]} 상품을 편집할 때는 그 상품의 갈래와 공용 분류가 함께 나와요.</p>

      {notice.text && <p className={`notice${notice.error ? ' notice-error' : ''}`} role={notice.error ? 'alert' : 'status'}>{notice.text}</p>}

      {!groups ? <LoadState request={request} loading="태그를 불러오는 중이에요…" title="태그를 불러오지 못했어요" /> : <div className="admin-groups" aria-busy={request.loading}>
        {!groups.length && <p className="muted">{tagScopeLabel[scope]} 갈래에는 아직 분류가 없어요.</p>}
        {groups.map((g) => (
          <section key={g.groupId} className="admin-group" aria-label={`${g.name} 분류`}>
            <header>
              <h2>{work.renameGroup
                ? <InlineName value={g.name} label="분류" onSave={(n) => run(() => work.renameGroup(g.groupId, n), `분류 이름을 ‘${n}’(으)로 바꿨어요.`)} />
                : g.name}</h2>
              <span className="muted">태그 {g.tags.length}개</span>
              {work.deleteGroup && <button type="button" className="link admin-danger" onClick={() => {
                if (g.tags.length || window.confirm(`‘${g.name}’ 분류를 지울까요?`)) run(() => work.deleteGroup(g.groupId), `‘${g.name}’ 분류를 지웠어요.`)
              }}>분류 삭제</button>}
            </header>
            <ul className="admin-tag-list">
              {g.tags.map((t) => (
                <li key={t.tagId} className={t.enabled ? '' : 'is-off'}>
                  <span className="admin-tag-name">#<InlineName value={t.name} label="태그" onSave={(n) => run(() => work.renameTag(t.tagId, n), `태그 이름을 ‘${n}’(으)로 바꿨어요.`)} /></span>
                  <span className="muted admin-tag-used">상품 {t.used}개</span>
                  {!t.enabled && <span className="admin-status is-STOPPED">사용 중지</span>}
                  <span className="admin-tag-actions">
                    <button type="button" className="link" onClick={() => {
                      const on = t.enabled // 바꾸기 전 상태로 문구를 정한다
                      run(() => work.setTagEnabled(t.tagId, !on), on ? `‘${t.name}’ 태그를 사용 중지했어요. 상품 카드와 새 상품 편집에서 빠져요.` : `‘${t.name}’ 태그를 다시 사용해요.`)
                    }}>
                      {t.enabled ? '사용 중지' : '다시 사용'}
                    </button>
                    {work.deleteTag && <button type="button" className="link admin-danger" onClick={() => {
                      if (t.used || window.confirm(`‘${t.name}’ 태그를 지울까요?`)) run(() => work.deleteTag(t.tagId), `‘${t.name}’ 태그를 지웠어요.`)
                    }}>삭제</button>}
                  </span>
                </li>
              ))}
              {!g.tags.length && <li className="muted">아직 태그가 없어요.</li>}
            </ul>
            <AddForm placeholder="새 태그 이름" label={`${g.name}에 태그 추가`} onAdd={(n) => run(() => work.addTag(g.groupId, n), `‘${n}’ 태그를 추가했어요.`)} />
          </section>
        ))}
        {work.addGroup && <section className="admin-group admin-group-new" aria-label="분류 추가">
          <h2>새 분류</h2>
          <p className="muted">{tagScopeLabel[scope]} 갈래에 분류를 더해요. 예) 두께감, 신축성</p>
          <AddForm placeholder="새 분류 이름" label={`${tagScopeLabel[scope]} 분류 추가`} onAdd={(n) => run(() => work.addGroup(scope, n), `‘${n}’ 분류를 추가했어요.`)} />
        </section>}
      </div>}
      <p className="muted admin-foot-note">이름을 누르면 바로 고칠 수 있어요(Enter 저장, Esc 취소). 쓰지 않는 태그는 사용 중지하면 쇼핑 화면에서 빠져요.</p>
    </div>
  )
}
