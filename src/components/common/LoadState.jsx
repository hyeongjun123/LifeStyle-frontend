import { Empty } from './Empty.jsx'

/** 불러오는 중이거나 서버 문제로 못 불러왔을 때 보여 줄 내용. request는 useMemberRequest의 결과 */
export function LoadState({ request, loading = '불러오는 중이에요…', title = '불러오지 못했어요', desc = '서버에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.' }) {
  if (request.loading) return <p className="muted" role="status">{loading}</p>
  return (
    <Empty title={title} desc={desc}>
      <button type="button" className="btn secondary" onClick={request.retry}>다시 시도</button>
    </Empty>
  )
}
