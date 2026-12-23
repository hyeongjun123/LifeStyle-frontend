import { useState } from 'react'
import { createTag, createTagGroup, fetchCategoryGroups, fetchTagGroups, renameTag, renameTagGroup, setGroupRequiredAll, setTagEnabled } from '../../api/adminTagApi.js'
import { useCart } from '../../cart/cartStore.js'
import { ActionNotice } from '../../components/admin/ActionNotice.jsx'
import { AddForm } from '../../components/admin/AddForm.jsx'
import { InlineName } from '../../components/admin/InlineName.jsx'
import { LoadState } from '../../components/common/LoadState.jsx'
import { MyHead } from '../../components/common/MyHead.jsx'
import { sampleTagApi, sampleTagGroups, tagScopeLabel } from '../../data/sampleAdmin.js'
import { useAdminAction } from '../../hooks/useAdminAction.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'
import { particle } from '../../utils/particle.js'

// M-06 태그 관리 (F-ADM-14). 의류·가구·공용 세 갈래로 나눠 태그를 추가·수정·사용 중지한다.
// F-ADM-15 필수 분류는 분류 카드의 '필수' 체크로 상품군 단위로 정한다(문서대로). 서버는 하위 카테고리마다 저장하므로
// 그 상품군의 종류 전부에 같은 값을 보낸다. 종류마다 다르면 반쯤 찬 체크로 보인다. 샘플은 필수 분류 없음. 태그 개수 제한은 없다.
// 분류는 추가·이름 수정까지 된다. 태그 삭제와 분류 삭제는 서버에 없어서(사용 중지로 대신) 개발용 샘플 로그인에서만 보인다.
const messages = {
  DUPLICATE_TAG: '이 분류에 같은 이름의 태그가 있어요.',
  DUPLICATE_TAG_GROUP: '같은 이름의 분류가 이미 있어요. 분류 이름은 의류·가구·공용 전체에서 겹칠 수 없어요.',
}
const serverTagApi = { addTag: createTag, renameTag, setTagEnabled, addGroup: createTagGroup, renameGroup: renameTagGroup }
const scopes = ['clothes', 'furniture', 'common']
const noSample = () => null // 샘플 로그인에는 필수 분류가 없다
const groupExample = { clothes: '두께감, 신축성', furniture: '형태, 마감', common: '디자인 특징' }
const scopeDesc = {
  clothes: '스타일·계절·핏·상황처럼 옷에만 붙는 분류예요.',
  furniture: '인테리어 스타일·공간·분위기처럼 가구에만 붙는 분류예요.',
  common: '색감·디자인 특징처럼 옷과 가구 모두에 붙는 분류예요.',
}

// 태그를 바꾸면 영향을 받는 상품 수를 덧붙인다
const withImpact = (text) => ({ affected, resync }) => text
  + (affected ? ` 연결된 상품 ${affected}개에 반영돼요.` : '')
  + (resync ? ` 그중 ${resync}개는 AI 검색 데이터도 다시 만들어요.` : '')

export default function AdminTagsPage() {
  const [scope, setScope] = useState('clothes')
  const { version, notice, clearNotice, run } = useAdminAction(messages)
  const { source } = useCart()
  const work = source === 'sample' ? sampleTagApi : serverTagApi
  const request = useMemberRequest({ version }, fetchTagGroups, sampleTagGroups)
  const categories = useMemberRequest({ version }, fetchCategoryGroups, noSample).data // 하위 카테고리별 필수 분류

  const tagGroups = request.data
  const countOf = (s) => tagGroups?.filter((g) => g.scope === s).length ?? '–'
  const groups = tagGroups?.filter((g) => g.scope === scope)
  // 분류가 걸리는 종류들(공용 분류는 의류·가구 모두)과 그중 필수로 정한 수
  const requiredOf = (g) => {
    const targets = categories?.filter((c) => g.scope === 'common' || c.scope === g.scope) ?? []
    const on = targets.filter((c) => c.groups.some((x) => x.groupId === g.groupId && x.required)).length
    return { targets, state: !targets.length ? null : on === targets.length ? 'all' : on ? 'some' : 'none' }
  }

  return (
    <div className="my-sub admin-page">
      <MyHead eyebrow="Tags" title="태그 관리" desc="상품 카드에 #태그로 보이고, AI 검색이 상품을 고를 때도 써요." />

      <div className="list-tabs admin-scope-tabs" role="tablist" aria-label="태그 갈래">
        {scopes.map((s) => (
          <button key={s} type="button" role="tab" aria-selected={scope === s} onClick={() => { setScope(s); clearNotice() }}>
            {tagScopeLabel[s]} <span className="chip-count">{countOf(s)}</span>
          </button>
        ))}
      </div>
      <p className="muted admin-scope-desc">{scopeDesc[scope]} 상품을 편집할 때는 그 상품의 갈래와 공용 분류가 함께 나와요.{categories && ' ‘필수’로 체크한 분류는 상품을 등록할 때 태그를 1개 이상 골라야 해요.'}</p>

      <ActionNotice notice={notice} />


      {!groups ? <LoadState request={request} loading="태그를 불러오는 중이에요…" title="태그를 불러오지 못했어요" /> : <div className="admin-groups" aria-busy={request.loading}>
        {!groups.length && <p className="muted">{tagScopeLabel[scope]} 갈래에는 아직 분류가 없어요.</p>}
        {groups.map((g) => { const req = requiredOf(g); return (
          <section key={g.groupId} className="admin-group" aria-label={`${g.name} 분류`}>
            <header>
              <h2>{work.renameGroup
                ? <InlineName value={g.name} label="분류" onSave={(n) => run(() => work.renameGroup(g.groupId, n), `분류 이름을 ‘${n}’${particle(n, '으로/로')} 바꿨어요.`)} />
                : g.name}</h2>
              <span className="muted">태그 {g.tags.length}개</span>
              {req.state && (
                <label className="admin-required-toggle" title={req.state === 'some' ? '종류마다 달라요. 누르면 모두 필수로 맞춰요.' : undefined}>
                  <input type="checkbox" checked={req.state === 'all'} ref={(el) => { if (el) el.indeterminate = req.state === 'some' }}
                    onChange={() => {
                      const on = req.state !== 'all'
                      run(() => setGroupRequiredAll(req.targets, g.groupId, on), on
                        ? `‘${g.name}’ 분류를 필수로 정했어요. 상품을 등록할 때 이 분류의 태그를 1개 이상 골라야 해요.`
                        : `‘${g.name}’ 분류를 선택으로 바꿨어요. 태그를 비워도 등록돼요.`)
                    }} />
                  필수
                </label>
              )}
              {work.deleteGroup && <button type="button" className="link admin-danger" onClick={() => {
                if (g.tags.length || window.confirm(`‘${g.name}’ 분류를 지울까요?`)) run(() => work.deleteGroup(g.groupId), `‘${g.name}’ 분류를 지웠어요.`)
              }}>분류 삭제</button>}
            </header>
            <ul className="admin-tag-list">
              {g.tags.map((t) => (
                <li key={t.tagId} className={t.enabled ? '' : 'is-off'}>
                  <span className="admin-tag-name">#<InlineName value={t.name} label="태그" onSave={(n) => run(() => work.renameTag(t.tagId, n), withImpact(`태그 이름을 ‘${n}’${particle(n, '으로/로')} 바꿨어요.`))} /></span>
                  <span className="muted admin-tag-used">상품 {t.used}개</span>
                  {!t.enabled && <span className="admin-status is-STOPPED">사용 중지</span>}
                  <span className="admin-tag-actions">
                    <button type="button" className="link" onClick={() => {
                      const on = t.enabled // 바꾸기 전 상태로 문구를 정한다
                      run(() => work.setTagEnabled(t.tagId, !on), withImpact(on ? `‘${t.name}’ 태그를 사용 중지했어요. 상품 카드와 새 상품 편집에서 빠져요.` : `‘${t.name}’ 태그를 다시 사용해요.`))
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
        ) })}
        {work.addGroup && <section className="admin-group admin-group-new" aria-label="분류 추가">
          <h2>새 분류</h2>
          <p className="muted">{tagScopeLabel[scope]} 갈래에 분류를 더해요. 예) {groupExample[scope]} · 이름은 다른 갈래의 분류와도 겹칠 수 없어요.</p>
          <AddForm placeholder="새 분류 이름" label={`${tagScopeLabel[scope]} 분류 추가`} onAdd={(n) => run(() => work.addGroup(scope, n), `‘${n}’ 분류를 추가했어요.`)} />
        </section>}
      </div>}
      <p className="muted admin-foot-note">이름을 누르면 바로 고칠 수 있어요(Enter 저장, Esc 취소). 쓰지 않는 태그는 사용 중지하면 쇼핑 화면에서 빠져요.</p>
    </div>
  )
}
