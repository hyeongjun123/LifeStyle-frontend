import { fetchCategoryGroups, setGroupRequired } from '../../api/adminTagApi.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'
import { LoadState } from '../common/LoadState.jsx'

const noSample = () => null // 샘플 로그인에서는 이 칸을 보여 주지 않는다

/**
 * F-ADM-15 필수 분류. 행은 하위 카테고리(셔츠·소파 등), 열은 그 갈래와 공용 분류.
 * 체크한 분류는 상품을 등록할 때 태그를 1개 이상 골라야 한다. 체크하면 바로 저장한다.
 */
export function RequiredGroups({ scope, tagGroups, version, run }) {
  const request = useMemberRequest({ version }, fetchCategoryGroups, noSample)
  const categories = request.data?.filter((c) => c.scope === scope)
  const columns = tagGroups.filter((g) => g.scope === scope || g.scope === 'common')
  return (
    <section className="admin-group admin-required" aria-labelledby="admin-required-title">
      <header>
        <h2 id="admin-required-title">필수 분류</h2>
        <span className="muted">체크한 분류는 상품을 등록할 때 태그를 1개 이상 골라야 해요. 나머지는 비워도 돼요.</span>
      </header>
      {!categories ? <LoadState request={request} loading="필수 분류를 불러오는 중이에요…" title="필수 분류를 불러오지 못했어요" /> : (
        <table className="admin-table admin-required-table" aria-busy={request.loading}>
          <thead>
            <tr>
              <th scope="col">종류</th>
              {columns.map((g) => <th key={g.groupId} scope="col">{g.name}{g.scope === 'common' && <span className="muted"> · 공용</span>}</th>)}
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.categoryId}>
                <th scope="row">{c.name}</th>
                {columns.map((g) => {
                  const on = c.groups.some((x) => x.groupId === g.groupId && x.required)
                  return (
                    <td key={g.groupId}>
                      <input type="checkbox" checked={on} aria-label={`${c.name} ${g.name} 필수`}
                        onChange={() => run(() => setGroupRequired(c, g.groupId, !on),
                          on ? `‘${c.name}’의 ‘${g.name}’ 분류를 선택으로 바꿨어요.` : `‘${c.name}’의 ‘${g.name}’ 분류를 필수로 정했어요.`)} />
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
